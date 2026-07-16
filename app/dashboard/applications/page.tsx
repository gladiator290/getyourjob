'use client'

import React, { useState, useEffect } from 'react'
import { 
  FileCheck, 
  Plus, 
  Trash2, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  Search, 
  Filter, 
  RefreshCw, 
  Calendar,
  AlertCircle,
  CheckCircle,
  HelpCircle,
  KeyRound,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface Application {
  id: string
  job_id: string | null
  date_applied: string
  status: 'applied' | 'interview' | 'rejected' | 'offer' | 'saved' | 'Applied — pending confirmation'
  portal_name: string | null
  login_id_used: string | null
  password_encrypted: string | null
  has_password?: boolean
  application_link: string | null
  source: string | null
  applied_tier: 'A' | 'B' | 'Manual' | null
  notes: string | null
  job_listings?: {
    title: string
    company: string
    location: string | null
    source: string
    apply_url: string
  } | null
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  
  // Feedback states
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Re-auth Modal for Decryption
  const [reauthOpen, setReauthOpen] = useState(false)
  const [reauthPassword, setReauthPassword] = useState('')
  const [activeAppToReveal, setActiveAppToReveal] = useState<string | null>(null)
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, string>>({})
  const [reauthError, setReauthError] = useState<string | null>(null)
  const [reauthLoading, setReauthLoading] = useState(false)

  // Add Manual Entry Dialog State
  const [addOpen, setAddOpen] = useState(false)
  const [newApp, setNewApp] = useState({
    company: '',
    role: '',
    date_applied: new Date().toISOString().split('T')[0],
    status: 'applied' as Application['status'],
    portal_name: '',
    login_id_used: '',
    password_plaintext: '',
    application_link: '',
    applied_tier: 'Manual' as Application['applied_tier'],
    notes: ''
  })

  const fetchApplications = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/applications/get')
      const json = await res.json()
      if (json.data) {
        setApplications(json.data)
      }
    } catch (err) {
      console.error('Failed to fetch applications:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchApplications()
  }, [])

  // Change inline status
  const handleStatusChange = async (id: string, newStatus: Application['status']) => {
    try {
      const res = await fetch('/api/applications/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      })
      if (res.ok) {
        setApplications(prev => 
          prev.map(app => app.id === id ? { ...app, status: newStatus } : app)
        )
        setSuccessMsg('Application status updated.')
        setTimeout(() => setSuccessMsg(null), 2000)
      }
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  // Delete application
  const handleDeleteApplication = async (id: string) => {
    if (!confirm('Are you sure you want to delete this application record?')) return
    try {
      const res = await fetch('/api/applications/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      })
      if (res.ok) {
        setApplications(prev => prev.filter(app => app.id !== id))
        setSuccessMsg('Record deleted successfully.')
        setTimeout(() => setSuccessMsg(null), 2000)
      }
    } catch (err) {
      console.error('Failed to delete application:', err)
    }
  }

  // Open Reauth Modal
  const requestPasswordReveal = (appId: string) => {
    if (revealedPasswords[appId]) {
      // Toggle back to masked
      const updated = { ...revealedPasswords }
      delete updated[appId]
      setRevealedPasswords(updated)
      return
    }
    
    setReauthPassword('')
    setReauthError(null)
    setActiveAppToReveal(appId)
    setReauthOpen(true)
  }

  // Execute Decryption call
  const handleRevealPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeAppToReveal || !reauthPassword) return
    setReauthLoading(true)
    setReauthError(null)

    try {
      const res = await fetch('/api/applications/reveal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: activeAppToReveal,
          password: reauthPassword
        })
      })

      const data = await res.json()
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to authenticate and reveal credential.')
      }

      setRevealedPasswords(prev => ({
        ...prev,
        [activeAppToReveal]: data.password_plaintext
      }))
      setReauthOpen(false)
    } catch (err: any) {
      setReauthError(err.message || 'Verification failed.')
    } finally {
      setReauthLoading(false)
    }
  }

  // Add Manual Entry
  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newApp.company || !newApp.role) {
      setErrorMsg('Company and Position are required fields.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const res = await fetch('/api/applications/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newApp.role,
          company: newApp.company,
          status: newApp.status,
          portal_name: newApp.portal_name,
          login_id_used: newApp.login_id_used,
          password_plaintext: newApp.password_plaintext,
          application_link: newApp.application_link,
          applied_tier: newApp.applied_tier,
          notes: newApp.notes,
          date_applied: newApp.date_applied,
          source: 'manual'
        })
      })

      const data = await res.json()
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to save manual application.')
      }

      setSuccessMsg('Manual application added successfully!')
      fetchApplications()

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add manual entry.')
    } finally {
      setLoading(false)
      setAddOpen(false)
    }
  }

  // Filter & Search Applications
  const filteredApps = applications.filter(app => {
    const jobTitle = app.job_listings?.title || app.notes || ''
    const jobCompany = app.job_listings?.company || ''
    const matchesSearch = 
      jobTitle.toLowerCase().includes(searchTerm.toLowerCase()) || 
      jobCompany.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.portal_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter
    
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Applications Sheet</h1>
          <p className="text-sm text-slate-400">Manage, sort, and verify all your job applications in one place.</p>
        </div>
        <Button
          onClick={() => setAddOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-5 rounded-lg flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20"
        >
          <Plus className="w-4 h-4" />
          Add Application
        </Button>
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

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by role, company, or portal..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-800 bg-slate-900 text-white placeholder-slate-500 focus:outline-none text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-white text-xs focus:outline-none min-w-[150px]"
        >
          <option value="all">All Statuses</option>
          <option value="applied">Applied</option>
          <option value="Applied — pending confirmation">Pending Confirmation</option>
          <option value="interview">Interview Scheduled</option>
          <option value="saved">Saved / Later</option>
          <option value="offer">Offer Received</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Grid Spreadsheet view */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-md">
        <div className="overflow-x-auto min-w-full">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-5 py-3">Date Applied</th>
                <th className="px-5 py-3">Company</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Portal / URL</th>
                <th className="px-5 py-3">Login Details</th>
                <th className="px-5 py-3">Applied Tier</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx} className="border-b border-slate-850 animate-pulse">
                    <td className="px-5 py-4"><div className="w-16 h-3 bg-slate-850 rounded" /></td>
                    <td className="px-5 py-4"><div className="w-24 h-3 bg-slate-850 rounded" /></td>
                    <td className="px-5 py-4"><div className="w-32 h-3 bg-slate-850 rounded" /></td>
                    <td className="px-5 py-4"><div className="w-20 h-3 bg-slate-850 rounded" /></td>
                    <td className="px-5 py-4"><div className="w-28 h-3 bg-slate-850 rounded" /></td>
                    <td className="px-5 py-4"><div className="w-12 h-3 bg-slate-850 rounded" /></td>
                    <td className="px-5 py-4"><div className="w-20 h-6 bg-slate-850 rounded-full mx-auto" /></td>
                    <td className="px-5 py-4"><div className="w-12 h-6 bg-slate-850 rounded mx-auto" /></td>
                  </tr>
                ))
              ) : filteredApps.length > 0 ? (
                filteredApps.map((app) => {
                  const title = app.job_listings?.title || app.notes?.replace('[Manual Entry] ', '') || 'Job Application'
                  const company = app.job_listings?.company || 'Manual Entry'
                  const url = app.job_listings?.apply_url || app.application_link

                  const isSavedPass = revealedPasswords[app.id]

                  return (
                    <tr key={app.id} className="border-b border-slate-850 hover:bg-slate-950/30 transition-colors">
                      <td className="px-5 py-4 text-slate-300 font-medium shrink-0 whitespace-nowrap">
                        {app.date_applied ? app.date_applied.split('T')[0] : 'N/A'}
                      </td>
                      <td className="px-5 py-4 font-bold text-white max-w-[150px] truncate">{company}</td>
                      <td className="px-5 py-4 text-slate-200 max-w-[200px] truncate">{title}</td>
                      <td className="px-5 py-4 max-w-[150px] truncate">
                        {url ? (
                          <a 
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline"
                          >
                            {app.portal_name || 'Apply Link'}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-500">None</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {app.login_id_used ? (
                          <div className="space-y-1 text-[11px] max-w-[180px]">
                            <div className="text-slate-300 font-medium truncate">ID: {app.login_id_used}</div>
                            {app.has_password && (
                              <div className="flex items-center gap-2">
                                <span className="text-slate-400 font-mono tracking-wider">
                                  {isSavedPass ? isSavedPass : '••••••••'}
                                </span>
                                <button 
                                  onClick={() => requestPasswordReveal(app.id)}
                                  className="text-indigo-400 hover:text-white cursor-pointer transition-colors"
                                >
                                  {isSavedPass ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-500">None</span>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          app.applied_tier === 'A' 
                            ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
                            : app.applied_tier === 'B' 
                            ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                            : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                        }`}>
                          Tier {app.applied_tier || 'B'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value as Application['status'])}
                          className="px-2 py-1.5 rounded bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none cursor-pointer"
                        >
                          <option value="applied">Applied</option>
                          <option value="Applied — pending confirmation">Pending Confirmation</option>
                          <option value="interview">Interview Scheduled</option>
                          <option value="saved">Saved / Later</option>
                          <option value="offer">Offer Received</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() => handleDeleteApplication(app.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-500">
                    No applications matched your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Re-authenticate password reveal modal */}
      <AnimatePresence>
        {reauthOpen && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/60 z-50 px-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <button 
                onClick={() => setReauthOpen(false)}
                className="absolute right-4 top-4 text-slate-500 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              
              <div className="flex items-center gap-2 mb-4 text-indigo-400">
                <KeyRound className="w-5 h-5" />
                <h3 className="font-extrabold text-white text-base">Re-Authenticate</h3>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Please enter your GetYourJob account password to decrypt and reveal this job portal credential.
              </p>

              <form onSubmit={handleRevealPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    required
                    value={reauthPassword}
                    onChange={(e) => setReauthPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  />
                </div>

                {reauthError && (
                  <p className="text-xs text-rose-400 font-semibold">{reauthError}</p>
                )}

                <Button
                  type="submit"
                  disabled={reauthLoading}
                  className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg shadow-lg hover:shadow-indigo-500/20 text-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  {reauthLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Confirm Password'}
                </Button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Manual Entry modal */}
      <AnimatePresence>
        {addOpen && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/60 z-50 px-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md shadow-2xl relative"
            >
              <button 
                onClick={() => setAddOpen(false)}
                className="absolute right-4 top-4 text-slate-500 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              
              <div className="flex items-center gap-2 mb-4 text-indigo-400">
                <FileCheck className="w-5 h-5" />
                <h3 className="font-extrabold text-white text-base">Add Application</h3>
              </div>

              <form onSubmit={handleAddManual} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Company</label>
                    <input
                      type="text"
                      required
                      placeholder="Acme Corp"
                      value={newApp.company}
                      onChange={(e) => setNewApp({ ...newApp, company: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Position</label>
                    <input
                      type="text"
                      required
                      placeholder="Software Engineer"
                      value={newApp.role}
                      onChange={(e) => setNewApp({ ...newApp, role: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Date Applied</label>
                    <input
                      type="date"
                      value={newApp.date_applied}
                      onChange={(e) => setNewApp({ ...newApp, date_applied: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs text-slate-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Status</label>
                    <select
                      value={newApp.status}
                      onChange={(e) => setNewApp({ ...newApp, status: e.target.value as Application['status'] })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs"
                    >
                      <option value="applied">Applied</option>
                      <option value="interview">Interview Scheduled</option>
                      <option value="saved">Saved / Later</option>
                      <option value="offer">Offer Received</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Job Link / Portal URL</label>
                  <input
                    type="url"
                    placeholder="https://company.careers/job"
                    value={newApp.application_link}
                    onChange={(e) => setNewApp({ ...newApp, application_link: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Portal Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Workday"
                      value={newApp.portal_name}
                      onChange={(e) => setNewApp({ ...newApp, portal_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Login ID / Email</label>
                    <input
                      type="text"
                      placeholder="user@example.com"
                      value={newApp.login_id_used}
                      onChange={(e) => setNewApp({ ...newApp, login_id_used: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs"
                    />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Portal Password (encrypted)</label>
                    <input
                      type="password"
                      placeholder="Strong password used"
                      value={newApp.password_plaintext}
                      onChange={(e) => setNewApp({ ...newApp, password_plaintext: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Notes / Description</label>
                  <textarea
                    rows={2}
                    placeholder="Enter manual details..."
                    value={newApp.notes}
                    onChange={(e) => setNewApp({ ...newApp, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg shadow-lg hover:shadow-indigo-500/20 text-xs cursor-pointer"
                >
                  Create Record
                </Button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
