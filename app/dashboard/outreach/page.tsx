'use client'

import React, { useState, useEffect } from 'react'
import { 
  Mail, 
  Search, 
  CheckCircle, 
  AlertCircle, 
  Send, 
  RefreshCw, 
  Users, 
  Sparkles, 
  Clock, 
  ChevronRight,
  TrendingUp,
  Inbox,
  ThumbsUp,
  HelpCircle,
  FileCheck
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface Contact {
  email: string
  type: string
  verified: boolean
}

interface OutreachLog {
  id: string
  recipient_email: string
  subject: string
  body_text: string
  status: string
  opened: boolean
  replied: boolean
  reply_sentiment: 'positive' | 'negative' | 'neutral' | null
  follow_up_due_date: string
  created_at: string
  applications?: {
    id: string
    job_listings?: {
      title: string
      company: string
      description_text: string | null
    }
  } | null
}

interface Application {
  id: string
  job_listings?: {
    title: string
    company: string
    description_text: string | null
    apply_url: string
  }
}

export default function OutreachPage() {
  const [logs, setLogs] = useState<OutreachLog[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)

  // Feedback states
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Recruiter Email Finder state
  const [finderCompany, setFinderCompany] = useState('')
  const [finderDomain, setFinderDomain] = useState('')
  const [finderLoading, setFinderLoading] = useState(false)
  const [discoveredContacts, setDiscoveredContacts] = useState<Contact[]>([])
  const [finderMessage, setFinderMessage] = useState<string | null>(null)

  // Composer state
  const [selectedAppId, setSelectedAppId] = useState('')
  const [hrRecipient, setHrRecipient] = useState('')
  const [hrName, setHrName] = useState('')
  const [emailSubject, setEmailSubject] = useState('')
  const [emailBody, setEmailBody] = useState('')
  const [composeLoading, setComposeLoading] = useState(false)
  const [sendingOutreach, setSendingOutreach] = useState(false)
  const [sendsToday, setSendsToday] = useState(0)

  // Follow-up & Gap analysis state
  const [activeGapAnalysis, setActiveGapAnalysis] = useState<string | null>(null)
  const [gapAnalysisText, setGapAnalysisText] = useState<string | null>(null)
  const [gapLoading, setGapLoading] = useState(false)

  const fetchOutreachData = async () => {
    setLoading(true)
    try {
      // 1. Fetch outreach logs
      const logsRes = await fetch('/api/outreach/get')
      const logsJson = await logsRes.json()
      if (logsJson.data) {
        setLogs(logsJson.data)
        
        // Count sends today
        const todayStr = new Date().toISOString().split('T')[0]
        const todaySends = logsJson.data.filter(
          (log: any) => log.created_at.startsWith(todayStr)
        ).length
        setSendsToday(todaySends)
      }

      // 2. Fetch active applications to pre-fill compiler
      const appsRes = await fetch('/api/applications/get')
      const appsJson = await appsRes.json()
      if (appsJson.data) {
        // Keep applications that have active job listings
        setApplications(appsJson.data.filter((app: any) => app.job_listings))
      }
    } catch (err) {
      console.error('Failed to load outreach dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOutreachData()
  }, [])

  // Action: Domain MX check
  const handleVerifyDomain = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!finderCompany || !finderDomain) return
    setFinderLoading(true)
    setFinderMessage(null)
    setDiscoveredContacts([])

    try {
      const res = await fetch('/api/outreach/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: finderCompany,
          domain: finderDomain
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to verify domain')
      
      setDiscoveredContacts(data.contacts || [])
      setFinderMessage(data.message)
    } catch (err: any) {
      setErrorMsg(err.message || 'Finder verification failed.')
    } finally {
      setFinderLoading(false)
    }
  }

  // Pre-fill composer from application selector
  const handleSelectApp = (appId: string) => {
    setSelectedAppId(appId)
    const app = applications.find(a => a.id === appId)
    if (app && app.job_listings) {
      setFinderCompany(app.job_listings.company)
      // Guess domain name e.g. "Stripe" -> "stripe.com"
      const guessed = app.job_listings.company.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com'
      setFinderDomain(guessed)
    }
  }

  // Action: Call AI draft writer
  const handleGenerateDraft = async () => {
    if (!selectedAppId) {
      setErrorMsg('Please select an active application context.')
      return
    }
    setComposeLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    const app = applications.find(a => a.id === selectedAppId)
    if (!app || !app.job_listings) return

    try {
      const res = await fetch('/api/outreach/compose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle: app.job_listings.title,
          companyName: app.job_listings.company,
          jobDescription: app.job_listings.description_text,
          hrName
        })
      })

      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || 'Composition failed')

      setEmailSubject(data.subject)
      setEmailBody(data.body)
      setSuccessMsg('AI draft generated successfully!')
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to compose email.')
    } finally {
      setComposeLoading(false)
    }
  }

  // Action: Send email outreach
  const handleSendOutreach = async () => {
    if (!hrRecipient || !emailSubject || !emailBody) {
      setErrorMsg('Recipient email, subject, and body are required to send.')
      return
    }
    setSendingOutreach(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const res = await fetch('/api/outreach/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: selectedAppId || null,
          recipientEmail: hrRecipient,
          subject: emailSubject,
          bodyText: emailBody
        })
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Failed to dispatch email.')
      }

      setSuccessMsg('Outreach email dispatched successfully and logged!')
      setHrRecipient('')
      setHrName('')
      setEmailSubject('')
      setEmailBody('')
      fetchOutreachData()
    } catch (err: any) {
      setErrorMsg(err.message || 'Dispatch failed.')
    } finally {
      setSendingOutreach(false)
    }
  }

  // Action: AI Rejection Analysis (FR-6.9)
  const handleTriggerGapAnalysis = async (log: OutreachLog) => {
    const jdText = log.applications?.job_listings?.description_text
    if (!jdText) {
      setErrorMsg('No job description text found to run gap analysis.')
      return
    }
    setGapLoading(true)
    setGapAnalysisText(null)
    setActiveGapAnalysis(log.id)

    try {
      const res = await fetch('/api/resume/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetJD: jdText })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Analysis failed.')

      // Generate a short gap summary note from ATS Score Checker logic
      const score = data.finalScore
      let note = `ATS score comparison: ${score.overall}/100. `
      if (score.keywordMatch < 60) {
        note += `Keyword alignment is low (${score.keywordMatch}/100). The resume fails to highlight matching skills requested in the job description (Gap keywords: ${data.flaggedSkills?.slice(0, 4).join(', ') || 'n/a'}).`
      } else if (score.quantifiedImpact < 50) {
        note += `Achievements section lacks metrics (${score.quantifiedImpact}/100). The resume description bullets do not quantify scale, time saved, or performance metrics required for this seniority.`
      } else {
        note += `Resume has good formatting and keywords. Rejection might be due to experience timelines or localized application volumes.`
      }

      setGapAnalysisText(note)
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate analysis.')
    } finally {
      setGapLoading(false)
    }
  }

  // Compute Stats
  const totalSent = logs.length
  const repliedLogs = logs.filter(l => l.replied)
  const replyRate = totalSent > 0 ? Math.round((repliedLogs.length / totalSent) * 100) : 0
  const positiveReplies = logs.filter(l => l.reply_sentiment === 'positive').length
  const neutralReplies = logs.filter(l => l.reply_sentiment === 'neutral').length
  const negativeReplies = logs.filter(l => l.reply_sentiment === 'negative').length

  // Filter for follow ups (sent > 5 days ago and not replied)
  const fiveDaysAgo = new Date()
  fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5)
  const followUps = logs.filter(log => {
    const sentDate = new Date(log.created_at)
    return sentDate < fiveDaysAgo && !log.replied
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Mail className="w-6 h-6 text-indigo-400" />
          Outreach Dashboard
        </h1>
        <p className="text-sm text-slate-400">Discover verified hiring mailboxes, coordinate outreach drafts, and monitor reply sentiments.</p>
      </div>

      {/* Messages */}
      {successMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm rounded-lg flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-2 shadow-md">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Emails Sent</span>
          <h3 className="text-2xl font-bold text-white tracking-tight">{totalSent}</h3>
          <p className="text-[10px] text-slate-500">All-time outreach logs</p>
        </div>
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-2 shadow-md">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Response Rate</span>
          <h3 className="text-2xl font-bold text-indigo-400 tracking-tight">{replyRate}%</h3>
          <p className="text-[10px] text-slate-500">{repliedLogs.length} verified thread replies</p>
        </div>
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-2 shadow-md col-span-1 sm:col-span-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Reply Sentiments Breakdown</span>
          <div className="flex gap-4 pt-2.5">
            <div className="text-center flex-1">
              <div className="text-base font-bold text-emerald-400">{positiveReplies}</div>
              <div className="text-[9px] text-slate-500 uppercase font-semibold">Positive</div>
            </div>
            <div className="text-center flex-1">
              <div className="text-base font-bold text-slate-300">{neutralReplies}</div>
              <div className="text-[9px] text-slate-500 uppercase font-semibold">Neutral</div>
            </div>
            <div className="text-center flex-1">
              <div className="text-base font-bold text-rose-400">{negativeReplies}</div>
              <div className="text-[9px] text-slate-500 uppercase font-semibold">Negative</div>
            </div>
          </div>
        </div>
      </div>

      {/* Finder & Composer Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Email Finder & Composer */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Recruiter Email Finder */}
          <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
            <h3 className="font-extrabold text-white text-base">Hiring Email Finder</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Enter a company name and domain to verify active receiving mailboxes (DNS MX validation checks).</p>
            
            <form onSubmit={handleVerifyDomain} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Company e.g. Stripe"
                value={finderCompany}
                onChange={(e) => setFinderCompany(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <input
                type="text"
                required
                placeholder="Domain e.g. stripe.com"
                value={finderDomain}
                onChange={(e) => setFinderDomain(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <Button
                type="submit"
                disabled={finderLoading}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 cursor-pointer"
              >
                {finderLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Verify Domain'}
              </Button>
            </form>

            {/* Finder results */}
            {finderMessage && (
              <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800 space-y-2">
                <p className="text-[10px] text-indigo-300 font-semibold">{finderMessage}</p>
                {discoveredContacts.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {discoveredContacts.map((contact, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs">
                        <span className="text-slate-300 select-all font-mono">{contact.email}</span>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-slate-500">{contact.type}</span>
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Outreach Composer */}
          <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
            <h3 className="font-extrabold text-white text-base">Outreach Draft Composer</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Select an application context and write a target-targeted outreach draft using the email template.</p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Select active application */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Application Context</label>
                <select
                  value={selectedAppId}
                  onChange={(e) => handleSelectApp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none"
                >
                  <option value="">Select an application...</option>
                  {applications.map(app => (
                    <option key={app.id} value={app.id}>
                      {app.job_listings?.title} &bull; {app.job_listings?.company}
                    </option>
                  ))}
                </select>
              </div>

              {/* Recipient HR details */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">HR Recipient Email</label>
                <input
                  type="email"
                  placeholder="recruiter@company.com"
                  value={hrRecipient}
                  onChange={(e) => setHrRecipient(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1 col-span-1 sm:col-span-2">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">HR Recruiter Name (optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Sarah Jenkins"
                    value={hrName}
                    onChange={(e) => setHrName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none flex-1"
                  />
                  <Button
                    onClick={handleGenerateDraft}
                    disabled={composeLoading || !selectedAppId}
                    className="bg-slate-950 hover:bg-slate-900 border border-slate-800 text-indigo-400 font-semibold text-xs py-2 cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    {composeLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    AI Draft
                  </Button>
                </div>
              </div>
            </div>

            {/* Email Draft Fields */}
            <div className="space-y-3 pt-3 border-t border-slate-800">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Subject Line</label>
                <input
                  type="text"
                  placeholder="Application for role..."
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Email Body</label>
                <textarea
                  rows={8}
                  placeholder="Write or edit your recruiter email body here..."
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs resize-none focus:outline-none"
                />
              </div>

              {/* Warning cap logic (FR-6.7) */}
              {sendsToday >= 28 && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] rounded flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>Sender reputation warning: Sending more emails today may exceed the recommended safe cap of 30.</span>
                </div>
              )}

              {/* Send button */}
              <div className="flex justify-end pt-2">
                <Button
                  onClick={handleSendOutreach}
                  disabled={sendingOutreach || !hrRecipient || !emailSubject || !emailBody}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 px-6 flex items-center gap-2 cursor-pointer shadow-md shadow-indigo-600/20"
                >
                  {sendingOutreach ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  Send Outreach Email
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Follow-Ups & Rejection analysis */}
        <div className="space-y-6">
          
          {/* 1. Needs Follow-up Panel */}
          <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
            <div className="flex items-center gap-2 text-indigo-400">
              <Clock className="w-4 h-4" />
              <h3 className="font-extrabold text-white text-sm">Needs Follow-Up</h3>
            </div>
            
            <p className="text-[10px] text-slate-400 leading-relaxed">Recruiter emails sent more than 5 days ago that are currently waiting for replies.</p>

            <div className="space-y-3">
              {loading ? (
                <div className="w-full h-12 bg-slate-850 animate-pulse rounded" />
              ) : followUps.length > 0 ? (
                followUps.map((log) => {
                  const job = log.applications?.job_listings
                  return (
                    <div key={log.id} className="p-3 rounded-lg bg-slate-950/40 border border-slate-800 flex justify-between items-center gap-2 text-xs">
                      <div>
                        <div className="font-bold text-white truncate max-w-[120px]">{job?.title}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[120px]">{job?.company}</div>
                      </div>
                      <Button
                        onClick={() => {
                          setSelectedAppId(log.applications?.id || '')
                          setHrRecipient(log.recipient_email)
                          setEmailSubject(`Follow-up: Application for ${job?.title}`)
                          setEmailBody(`Hi Hiring Team,\n\nI wanted to follow up on my application for the ${job?.title} position sent last week. I remain highly interested. Please find my details attached.\n\nBest regards,\nJob Seeker`)
                        }}
                        size="sm"
                        className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[10px] py-0.5 px-2.5 cursor-pointer font-bold hover:bg-indigo-600 hover:text-white"
                      >
                        Draft Follow-Up
                      </Button>
                    </div>
                  )
                })
              ) : (
                <div className="text-center p-4 text-[10px] text-slate-500 border border-dashed border-slate-800 rounded">
                  No outreach emails currently require follow-ups.
                </div>
              )}
            </div>
          </div>

          {/* 2. ATS Rejection Gap Analysis (FR-6.9) */}
          <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
            <div className="flex items-center gap-2 text-rose-400">
              <AlertCircle className="w-4 h-4" />
              <h3 className="font-extrabold text-white text-sm">ATS Gap Analysis</h3>
            </div>
            
            <p className="text-[10px] text-slate-400 leading-relaxed">Evaluate job requirements for unresponsive outreach campaigns to diagnose potential candidate mismatch indicators.</p>

            <div className="space-y-3">
              {logs.slice(0, 3).map((log) => {
                const job = log.applications?.job_listings
                const isAnalyzing = activeGapAnalysis === log.id

                return (
                  <div key={log.id} className="p-3 rounded-lg bg-slate-950/40 border border-slate-850 space-y-2 text-xs">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="font-bold text-white truncate max-w-[150px]">{job?.title}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[150px]">{job?.company}</div>
                      </div>
                      
                      <button
                        onClick={() => handleTriggerGapAnalysis(log)}
                        disabled={gapLoading}
                        className="text-[10px] text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer shrink-0 font-bold disabled:opacity-50"
                      >
                        {isAnalyzing && gapLoading ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                        Analyze Gaps
                      </button>
                    </div>

                    {isAnalyzing && gapAnalysisText && (
                      <p className="text-[10px] leading-relaxed text-slate-400 bg-slate-900 border border-slate-800 p-2.5 rounded">
                        {gapAnalysisText}
                      </p>
                    )}
                  </div>
                )
              })}
              
              {logs.length === 0 && (
                <div className="text-center p-4 text-[10px] text-slate-500 border border-dashed border-slate-800 rounded">
                  Send outreach emails first to run gap analysis.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* All outreach logs list grid */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
        <h3 className="font-extrabold text-white text-base">Outreach Logs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-4 py-3">Date Sent</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3 text-center">Sentiment</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const job = log.applications?.job_listings
                const date = log.created_at ? log.created_at.split('T')[0] : 'N/A'
                
                let sentimentColor = 'text-slate-400 bg-slate-500/10'
                if (log.reply_sentiment === 'positive') sentimentColor = 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                else if (log.reply_sentiment === 'negative') sentimentColor = 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
                else if (log.reply_sentiment === 'neutral') sentimentColor = 'text-amber-400 bg-amber-500/10 border border-amber-500/20'

                return (
                  <tr key={log.id} className="border-b border-slate-850 hover:bg-slate-950/20">
                    <td className="px-4 py-3 text-slate-300 font-medium whitespace-nowrap">{date}</td>
                    <td className="px-4 py-3 font-bold text-white truncate max-w-[120px]">{job?.company || 'Direct'}</td>
                    <td className="px-4 py-3 text-slate-300 truncate max-w-[150px]">{job?.title || 'Unknown'}</td>
                    <td className="px-4 py-3 text-slate-400 select-all font-mono">{log.recipient_email}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${sentimentColor}`}>
                        {log.reply_sentiment || 'No response'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20 text-[9px] uppercase tracking-wide">
                        {log.status}
                      </span>
                    </td>
                  </tr>
                )
              })}

              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No outreach email logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
