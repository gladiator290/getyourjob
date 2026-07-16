'use client'

import React, { useState, useEffect } from 'react'
import { 
  Sparkles, 
  Search, 
  AlertCircle, 
  CheckCircle, 
  ArrowRight, 
  Layers, 
  FileText, 
  Download, 
  RefreshCw, 
  Settings,
  HelpCircle,
  Sliders,
  Copy,
  Printer
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface TailoredResume {
  summary: string
  skills_grouped: Record<string, string[]>
  experience_items: Array<{
    title: string
    company: string
    description: string
  }>
}

interface ScoreBreakdown {
  keywordMatch: number
  formatting: number
  completeness: number
  quantifiedImpact: number
  lengthFit: number
  overall: number
}

export default function BuilderPage() {
  const [resumeId, setResumeId] = useState<string | null>(null)
  const [originalResume, setOriginalResume] = useState<any>(null)
  const [targetJD, setTargetJD] = useState('')
  const [targetScore, setTargetScore] = useState(85)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'review'>('editor')

  // Scorer & tailoring responses
  const [atsScore, setAtsScore] = useState<ScoreBreakdown | null>(null)
  const [tailoredResume, setTailoredResume] = useState<TailoredResume | null>(null)
  const [flaggedSkills, setFlaggedSkills] = useState<string[]>([])
  const [iterations, setIterations] = useState<any[]>([])

  // Selection states
  const [acceptSummary, setAcceptSummary] = useState(true)
  const [acceptSkills, setAcceptSkills] = useState(true)
  const [acceptExperience, setAcceptExperience] = useState(true)

  // Status feedback
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Print preview state
  const [printOpen, setPrintOpen] = useState(false)

  // Fetch active resume on mount
  useEffect(() => {
    async function loadResume() {
      try {
        const res = await fetch('/api/resume/get')
        const json = await res.json()
        if (json.data) {
          setResumeId(json.data.id)
          setOriginalResume(json.data)
        }
      } catch (err) {
        console.error('Failed to load active resume:', err)
      }
    }
    loadResume()
  }, [])

  // Call tailoring optimization API
  const handleTailorResume = async () => {
    if (!targetJD.trim()) {
      setErrorMsg('Please paste a target Job Description first.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const res = await fetch('/api/resume/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetJD,
          targetScore
        })
      })

      const data = await res.json()
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Optimization failed.')
      }

      setAtsScore(data.finalScore)
      setTailoredResume(data.tailoredResume)
      setFlaggedSkills(data.flaggedSkills || [])
      setIterations(data.iterations || [])
      setActiveTab('review')
      setSuccessMsg('Resume optimization complete!')
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during tailoring.')
    } finally {
      setLoading(false)
    }
  }

  // Save tailored version to Supabase
  const handleSaveVersion = async () => {
    if (!resumeId || !tailoredResume || !atsScore) return
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      // Build final content based on accepted suggestions
      const finalSummary = acceptSummary ? tailoredResume.summary : (originalResume?.summary_text || '')
      const finalSkills = acceptSkills 
        ? Object.values(tailoredResume.skills_grouped).flat() 
        : (originalResume?.skills || [])
      const finalExperience = acceptExperience 
        ? tailoredResume.experience_items 
        : (originalResume?.experience_items || [])

      const res = await fetch('/api/resume/versions/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resume_profile_id: resumeId,
          version_label: `Tailored for JD (${atsScore.overall}% Match)`,
          content: {
            summary_text: finalSummary,
            skills: finalSkills,
            experience_items: finalExperience,
            education_items: originalResume?.education_items || []
          },
          ats_score: atsScore.overall,
          target_score: targetScore,
          iterations_used: iterations.length
        })
      })

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}))
        throw new Error(errJson.error || 'Failed to save tailored resume version.')
      }

      setSuccessMsg('Tailored version saved to your history!')
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save resume version.')
    } finally {
      setLoading(false)
    }
  }

  // Helper to trigger window.print for clean ATS formatting
  const handlePrintResume = () => {
    setPrintOpen(true)
    setTimeout(() => {
      window.print()
      setPrintOpen(false)
    }, 500)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-400" />
          AI Resume Tailoring
        </h1>
        <p className="text-sm text-slate-400">Scan keyword gaps and optimize your resume to beat ATS scores without fabrication.</p>
      </div>

      {/* Feedback Messages */}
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

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab('editor')}
          className={`px-5 py-2.5 font-semibold text-xs tracking-wide uppercase border-b-2 cursor-pointer ${
            activeTab === 'editor' 
              ? 'border-indigo-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          1. Optimizing Engine
        </button>
        <button
          onClick={() => atsScore && setActiveTab('review')}
          disabled={!atsScore}
          className={`px-5 py-2.5 font-semibold text-xs tracking-wide uppercase border-b-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            activeTab === 'review' 
              ? 'border-indigo-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          2. Score & Diff Review
        </button>
      </div>

      {/* Tab Contents */}
      <div className="grid grid-cols-1 gap-6">
        {activeTab === 'editor' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: paste JD */}
            <div className="lg:col-span-2 space-y-4">
              <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-white text-base">Target Job Description</h3>
                  <p className="text-xs text-slate-400">Paste the target requirements of the position you want to apply for.</p>
                </div>

                <textarea
                  rows={10}
                  placeholder="Paste the full job post requirements, skills, and expectations here..."
                  value={targetJD}
                  onChange={(e) => setTargetJD(e.target.value)}
                  className="w-full p-4 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Right Column: Score setter variables */}
            <div className="space-y-4">
              <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-6 shadow-md">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-white text-base">ATS Score Setter</h3>
                  <p className="text-xs text-slate-400">Set your ideal target ATS match rating (rubric-backed).</p>
                </div>

                {/* Score Target Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-400">Target Score:</span>
                    <span className="text-indigo-400">{targetScore}/100</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="95"
                    step="5"
                    value={targetScore}
                    onChange={(e) => setTargetScore(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>50 (Standard)</span>
                    <span>95 (Max safe optimization)</span>
                  </div>
                </div>

                {/* Actions */}
                <Button
                  onClick={handleTailorResume}
                  disabled={loading}
                  className="w-full py-6 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Optimizing Weakest Sections...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Optimize My Resume
                    </>
                  )}
                </Button>

                <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex gap-2.5 text-[11px] leading-relaxed text-slate-400">
                  <AlertCircle className="w-4 h-4 shrink-0 text-indigo-400 mt-0.5" />
                  <p>Our algorithms optimize bullet phrasings and highlight missing skills. They leave blank placeholders for metrics to prevent invention.</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // Review Tab
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: ATS Score Analysis */}
            <div className="space-y-4">
              <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-6 shadow-md">
                <div className="text-center space-y-2 border-b border-slate-850 pb-4">
                  <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">Overall ATS Score</span>
                  <div className="text-4xl font-extrabold text-indigo-400 tracking-tight">{atsScore?.overall}/100</div>
                  {iterations.length > 1 && (
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-full">
                      Setter mode: {iterations.length} passes run
                    </span>
                  )}
                </div>

                {/* Metric breakdown bars */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-300">Rubric breakdown:</h4>
                  
                  {/* Keyword Match (35%) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Keyword Match (35%)</span>
                      <span className="text-white font-semibold">{atsScore?.keywordMatch}/100</span>
                    </div>
                    <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${atsScore?.keywordMatch}%` }} />
                    </div>
                  </div>

                  {/* Formatting (25%) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">ATS Formatting (25%)</span>
                      <span className="text-white font-semibold">{atsScore?.formatting}/100</span>
                    </div>
                    <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${atsScore?.formatting}%` }} />
                    </div>
                  </div>

                  {/* Completeness (15%) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Section Completeness (15%)</span>
                      <span className="text-white font-semibold">{atsScore?.completeness}/100</span>
                    </div>
                    <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-blue-500 h-full rounded-full" style={{ width: `${atsScore?.completeness}%` }} />
                    </div>
                  </div>

                  {/* Quantified (15%) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Quantified Impact (15%)</span>
                      <span className="text-white font-semibold">{atsScore?.quantifiedImpact}/100</span>
                    </div>
                    <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-violet-500 h-full rounded-full" style={{ width: `${atsScore?.quantifiedImpact}%` }} />
                    </div>
                  </div>

                  {/* Length fit (10%) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Length/Page Fit (10%)</span>
                      <span className="text-white font-semibold">{atsScore?.lengthFit}/100</span>
                    </div>
                    <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full rounded-full" style={{ width: `${atsScore?.lengthFit}%` }} />
                    </div>
                  </div>
                </div>

                {/* Save version button */}
                <div className="space-y-2 border-t border-slate-850 pt-4">
                  <Button
                    onClick={handleSaveVersion}
                    disabled={loading}
                    className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/20 text-xs"
                  >
                    <FileText className="w-4 h-4" />
                    Save Version to History
                  </Button>
                  
                  <Button
                    onClick={handlePrintResume}
                    variant="outline"
                    className="w-full border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-900 text-xs py-5 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Print ATS-Safe PDF
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Columns: Diffs list */}
            <div className="lg:col-span-2 space-y-4">
              {/* Flagged skills guardrail warning */}
              {flaggedSkills.length > 0 && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-xl space-y-2 text-xs flex gap-3 items-start">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-extrabold text-white text-sm">Guardrail Check: Flagged Additions</h5>
                    <p className="leading-relaxed mt-1">The AI surfaced these keywords from the JD which are not explicitly traced inside your original profile skills list:</p>
                    <div className="flex flex-wrap gap-2 pt-2.5">
                      {flaggedSkills.map(skill => (
                        <span key={skill} className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-semibold">{skill}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Diffs comparison panels */}
              <div className="space-y-4">
                {/* 1. Summary comparison */}
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white text-sm">Role-Targeted Summary</h4>
                    <label className="flex items-center gap-2 text-xs text-slate-400 select-none cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptSummary}
                        onChange={(e) => setAcceptSummary(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-600 border-slate-800 bg-slate-950"
                      />
                      Accept Optimizations
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2 p-4 rounded-lg bg-slate-950/40 border border-slate-800">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Original summary</span>
                      <p className="text-slate-400 leading-relaxed">{originalResume?.summary_text || 'None'}</p>
                    </div>
                    <div className={`space-y-2 p-4 rounded-lg border ${
                      acceptSummary ? 'bg-indigo-950/20 border-indigo-500/20' : 'bg-slate-950/40 border-slate-800'
                    }`}>
                      <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">AI tailored summary</span>
                      <p className="text-slate-200 leading-relaxed font-semibold">{tailoredResume?.summary}</p>
                    </div>
                  </div>
                </div>

                {/* 2. Skills comparison */}
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white text-sm">Structured Skills Grouping</h4>
                    <label className="flex items-center gap-2 text-xs text-slate-400 select-none cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptSkills}
                        onChange={(e) => setAcceptSkills(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-600 border-slate-800 bg-slate-950"
                      />
                      Accept Optimizations
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2 p-4 rounded-lg bg-slate-950/40 border border-slate-800">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Original skills</span>
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {(originalResume?.skills || []).map((skill: string) => (
                          <span key={skill} className="px-2 py-0.5 bg-slate-800 rounded text-slate-400">{skill}</span>
                        ))}
                      </div>
                    </div>
                    <div className={`space-y-2 p-4 rounded-lg border ${
                      acceptSkills ? 'bg-indigo-950/20 border-indigo-500/20' : 'bg-slate-950/40 border-slate-800'
                    }`}>
                      <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">AI grouped categories</span>
                      <div className="space-y-3 pt-2">
                        {Object.entries(tailoredResume?.skills_grouped || {}).map(([category, items]) => (
                          <div key={category} className="space-y-1">
                            <div className="font-bold text-white text-[10px] uppercase tracking-wide">{category}</div>
                            <div className="flex flex-wrap gap-1">
                              {items.map(item => (
                                <span key={item} className="px-2 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded font-semibold text-[10px]">{item}</span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Experience comparison */}
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4 shadow-md">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white text-sm">Experience Bullets (Quantified Achievements)</h4>
                    <label className="flex items-center gap-2 text-xs text-slate-400 select-none cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptExperience}
                        onChange={(e) => setAcceptExperience(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-600 border-slate-800 bg-slate-950"
                      />
                      Accept Optimizations
                    </label>
                  </div>
                  
                  <div className="space-y-4">
                    {tailoredResume?.experience_items.map((item, idx) => {
                      const orig = originalResume?.experience_items?.[idx]
                      
                      return (
                        <div key={idx} className="border-t border-slate-850 pt-4 first:border-t-0 first:pt-0 space-y-2">
                          <h5 className="font-bold text-white text-xs">{item.title} &bull; {item.company}</h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px]">
                            <div className="space-y-2 p-3 rounded-lg bg-slate-950/40 border border-slate-850 text-slate-400 leading-relaxed whitespace-pre-line">
                              {orig?.description || 'No description'}
                            </div>
                            <div className={`space-y-2 p-3 rounded-lg border leading-relaxed whitespace-pre-line ${
                              acceptExperience ? 'bg-indigo-950/20 border-indigo-500/20 text-slate-200' : 'bg-slate-950/40 border-slate-850 text-slate-400'
                            }`}>
                              {item.description}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Styled Printable HTML Modal for ATS Export */}
      {printOpen && tailoredResume && (
        <div className="fixed inset-0 bg-white z-[9999] overflow-y-auto p-12 text-black font-serif text-sm">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Header info */}
            <div className="text-center space-y-1">
              <h1 className="text-2xl font-bold font-sans uppercase">{originalResume?.full_name || 'Your Name'}</h1>
              <p className="text-xs text-gray-600 font-sans">
                {originalResume?.email || 'email@example.com'} &bull; {originalResume?.phone || 'Phone'} &bull; {originalResume?.location || 'Location'}
              </p>
            </div>

            {/* Summary */}
            <div className="space-y-1">
              <h3 className="text-xs font-bold uppercase border-b border-black pb-0.5 font-sans">Professional Summary</h3>
              <p className="leading-relaxed text-xs">{acceptSummary ? tailoredResume.summary : (originalResume?.summary_text || '')}</p>
            </div>

            {/* Experience */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase border-b border-black pb-0.5 font-sans">Work Experience</h3>
              {(acceptExperience ? tailoredResume.experience_items : (originalResume?.experience_items || [])).map((exp: any, idx: number) => {
                const orig = originalResume?.experience_items?.[idx]
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between font-sans text-xs font-bold">
                      <span>{exp.title} &bull; {exp.company}</span>
                      <span>{orig?.start_date || 'Start'} - {orig?.end_date || 'Present'}</span>
                    </div>
                    <ul className="list-disc pl-5 text-xs space-y-1">
                      {exp.description.split('\n').map((bullet: string, bIdx: number) => (
                        <li key={bIdx}>{bullet.replace(/^-/, '').trim()}</li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>

            {/* Education */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase border-b border-black pb-0.5 font-sans">Education</h3>
              {(originalResume?.education_items || []).map((edu: any, idx: number) => (
                <div key={idx} className="flex justify-between text-xs">
                  <span className="font-bold">{edu.degree} &bull; {edu.school}</span>
                  <span>{edu.start_date || ''} - {edu.end_date || ''}</span>
                </div>
              ))}
            </div>

            {/* Skills */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase border-b border-black pb-0.5 font-sans">Skills</h3>
              {acceptSkills ? (
                <div className="space-y-1 text-xs">
                  {Object.entries(tailoredResume.skills_grouped).map(([category, items]) => (
                    <div key={category}>
                      <span className="font-bold">{category}: </span>
                      <span>{items.join(', ')}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs">{(originalResume?.skills || []).join(', ')}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
