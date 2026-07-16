'use client'

import React, { useState, useEffect } from 'react'
import { 
  Search, 
  Filter, 
  MapPin, 
  DollarSign, 
  Calendar, 
  Briefcase, 
  ChevronDown, 
  ExternalLink, 
  Bookmark, 
  Check, 
  AlertCircle,
  TrendingUp,
  RefreshCw,
  SlidersHorizontal
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface Job {
  id?: string
  source: string
  source_job_id: string
  title: string
  company: string
  location: string | null
  remote_type: 'onsite' | 'remote' | 'hybrid' | null
  salary_min: number | null
  salary_max: number | null
  salary_disclosed: boolean
  experience_min_years: number | null
  experience_max_years: number | null
  job_type: 'full_time' | 'internship' | 'contract' | 'part_time' | null
  posted_date: string | null
  apply_url: string
  description_text: string | null
  is_active: boolean
  match_score?: number
}

export default function SearchPage() {
  // Query & Loading states
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [jobs, setJobs] = useState<Job[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [userExperience, setUserExperience] = useState<number>(0)
  
  // Feedback states
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [savedJobs, setSavedJobs] = useState<Set<string>>(new Set())

  // Filters state
  const [selectedExpBand, setSelectedExpBand] = useState<string>('all')
  const [selectedRemoteType, setSelectedRemoteType] = useState<string>('all')
  const [selectedJobType, setSelectedJobType] = useState<string>('all')
  const [salaryDisclosedOnly, setSalaryDisclosedOnly] = useState<boolean>(false)
  const [maxSalaryLimit, setMaxSalaryLimit] = useState<number>(200000)
  const [showFilters, setShowFilters] = useState(false)

  // Sorting state
  const [sortBy, setSortBy] = useState<string>('relevance') // 'relevance' | 'newest' | 'salary' | 'experience'

  // Pre-fill query based on resume on mount
  useEffect(() => {
    async function loadResumeQuery() {
      try {
        const res = await fetch('/api/resume/get')
        const json = await res.json()
        if (json.data) {
          const primaryTitle = json.data.job_titles?.[0]?.title || ''
          setUserExperience(Number(json.data.total_experience_years) || 0)
          if (primaryTitle) {
            setQuery(primaryTitle)
            // Auto run first search
            executeSearch(primaryTitle)
          }
        }
      } catch (err) {
        console.error('Failed to pre-fill search query:', err)
      }
    }
    loadResumeQuery()
  }, [])

  // Load user's saved jobs from Supabase applications table on mount
  useEffect(() => {
    async function fetchSavedJobs() {
      try {
        // Fetch rows in applications with status 'saved' or any status
        const res = await fetch('/api/applications/get') // Will be built in Batch 4, fallback for now
        const json = await res.json().catch(() => ({}))
        if (json.data) {
          const savedIds = new Set<string>(
            json.data.map((app: any) => app.job_id || app.source_job_id)
          )
          setSavedJobs(savedIds)
        }
      } catch (err) {
        console.error('Failed to load saved jobs:', err)
      }
    }
    fetchSavedJobs()
  }, [])

  const executeSearch = async (searchTerm?: string) => {
    setLoading(true)
    setErrorMsg(null)
    setHasSearched(true)

    try {
      const res = await fetch('/api/jobs/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchTerm || query })
      })

      const data = await res.json()

      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to search job listings.')
      }

      setJobs(data.jobs || [])
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while searching.')
    } finally {
      setLoading(false)
    }
  }

  // Save / Bookmark Job
  const handleSaveJob = async (job: Job) => {
    try {
      // Opt-in saved jobs tracking
      const jobSourceId = job.id || job.source_job_id
      if (savedJobs.has(jobSourceId)) return

      // Hit API endpoint (which we will build in Batch 4). For now, simulate client-side save and log details.
      // We will perform a POST to /api/applications/save
      const res = await fetch('/api/applications/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: job.id,
          status: 'saved',
          portal_name: job.source,
          application_link: job.apply_url,
          source: job.source,
          notes: 'Saved from Search Matches'
        })
      }).catch(() => null)

      // Update local set
      const updated = new Set(savedJobs)
      updated.add(jobSourceId)
      setSavedJobs(updated)
    } catch (err) {
      console.error('Failed to save job:', err)
    }
  }

  // Handle assisted direct apply click (Tier B flow)
  const handleApplyClick = async (job: Job) => {
    window.open(job.apply_url, '_blank')
    try {
      await fetch('/api/applications/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: job.id,
          status: 'Applied — pending confirmation',
          portal_name: job.source,
          application_link: job.apply_url,
          source: job.source,
          applied_tier: 'B',
          notes: 'Assisted direct apply link clicked'
        })
      })
    } catch (err) {
      console.error('Failed to log assisted direct apply click:', err)
    }
  }

  // Filter Logic
  const filteredJobs = jobs.filter(job => {
    // 1. Experience filter
    if (selectedExpBand !== 'all') {
      const exp = job.experience_min_years
      if (exp === null) {
        // If not specified, we keep it (graceful)
      } else {
        if (selectedExpBand === '0-1' && exp > 1) return false
        if (selectedExpBand === '1-3' && (exp < 1 || exp > 3)) return false
        if (selectedExpBand === '3-5' && (exp < 3 || exp > 5)) return false
        if (selectedExpBand === '5-8' && (exp < 5 || exp > 8)) return false
        if (selectedExpBand === '8+' && exp < 8) return false
      }
    }

    // 2. Remote Type filter
    if (selectedRemoteType !== 'all') {
      if (job.remote_type !== selectedRemoteType) return false
    }

    // 3. Job Type filter
    if (selectedJobType !== 'all') {
      if (job.job_type !== selectedJobType) return false
    }

    // 4. Salary filters
    if (salaryDisclosedOnly && !job.salary_disclosed) {
      return false
    }
    if (job.salary_disclosed && job.salary_min && job.salary_min > maxSalaryLimit) {
      return false
    }

    // Default return
    return true
  })

  // Sort Logic
  const sortedJobs = [...filteredJobs].sort((a, b) => {
    if (sortBy === 'relevance') {
      return (b.match_score || 0) - (a.match_score || 0)
    }
    if (sortBy === 'newest') {
      const dateA = a.posted_date ? new Date(a.posted_date).getTime() : 0
      const dateB = b.posted_date ? new Date(b.posted_date).getTime() : 0
      return dateB - dateA
    }
    if (sortBy === 'salary') {
      const salA = a.salary_max || a.salary_min || 0
      const salB = b.salary_max || b.salary_min || 0
      return salB - salA
    }
    if (sortBy === 'experience') {
      // Sort by closest to user's experience years
      const expA = a.experience_min_years !== null ? Math.abs(a.experience_min_years - userExperience) : 99
      const expB = b.experience_min_years !== null ? Math.abs(b.experience_min_years - userExperience) : 99
      return expA - expB
    }
    return 0
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">Live Job Search</h1>
        <p className="text-sm text-slate-400">Search and scan active, de-duplicated jobs mapped directly to your ATS score.</p>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="p-4 border border-rose-500/30 bg-rose-500/10 text-rose-300 rounded-xl flex gap-3 items-start text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Search Input Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search job titles or keywords (e.g. React Developer)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && executeSearch()}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-800 bg-slate-900 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
          />
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className={`border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 flex items-center gap-2 cursor-pointer ${
              showFilters ? 'ring-2 ring-indigo-500' : ''
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </Button>
          <Button
            onClick={() => executeSearch()}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 cursor-pointer shadow-lg shadow-indigo-600/20"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Search Matches'}
          </Button>
        </div>
      </div>

      {/* Expandable Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Experience band */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Experience Level</label>
                <select
                  value={selectedExpBand}
                  onChange={(e) => setSelectedExpBand(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Experience Levels</option>
                  <option value="0-1">Entry Level (0-1 yrs)</option>
                  <option value="1-3">Junior (1-3 yrs)</option>
                  <option value="3-5">Mid Level (3-5 yrs)</option>
                  <option value="5-8">Senior (5-8 yrs)</option>
                  <option value="8+">Lead / Principal (8+ yrs)</option>
                </select>
              </div>

              {/* Remote option */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Workplace Type</label>
                <select
                  value={selectedRemoteType}
                  onChange={(e) => setSelectedRemoteType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Locations</option>
                  <option value="remote">Remote Only</option>
                  <option value="hybrid">Hybrid Only</option>
                  <option value="onsite">Onsite Only</option>
                </select>
              </div>

              {/* Job type option */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Employment Type</label>
                <select
                  value={selectedJobType}
                  onChange={(e) => setSelectedJobType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Job Types</option>
                  <option value="full_time">Full-Time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                  <option value="part_time">Part-Time</option>
                </select>
              </div>

              {/* Salary toggle */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Salary Filter</label>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="salary_disclosed"
                    checked={salaryDisclosedOnly}
                    onChange={(e) => setSalaryDisclosedOnly(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 border-slate-700 bg-slate-950 rounded focus:ring-indigo-500"
                  />
                  <label htmlFor="salary_disclosed" className="text-xs text-slate-300 select-none">Disclosed salaries only</label>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Results View */}
      <div className="space-y-4">
        {/* Sort & Info header */}
        {jobs.length > 0 && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-900 pb-4">
            <span className="text-xs text-slate-400">
              Showing {sortedJobs.length} matches (filtered from {jobs.length} total)
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 shrink-0">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none"
              >
                <option value="relevance">Relevance (Match %)</option>
                <option value="newest">Newest Postings</option>
                <option value="salary">Highest Salary</option>
                <option value="experience">Experience Match</option>
              </select>
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="space-y-4">
          {loading ? (
            // Skeletons
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="p-6 bg-slate-900 border border-slate-850 rounded-xl space-y-3.5 animate-pulse">
                <div className="flex justify-between items-start">
                  <div className="space-y-2 flex-1">
                    <div className="w-[45%] h-5 bg-slate-800 rounded" />
                    <div className="w-[30%] h-3.5 bg-slate-800 rounded" />
                  </div>
                  <div className="w-12 h-6 bg-slate-800 rounded-full" />
                </div>
                <div className="flex gap-4 pt-2">
                  <div className="w-20 h-4 bg-slate-800 rounded" />
                  <div className="w-20 h-4 bg-slate-800 rounded" />
                </div>
              </div>
            ))
          ) : sortedJobs.length > 0 ? (
            sortedJobs.map((job, idx) => {
              const match = job.match_score || 0
              let matchColor = 'text-slate-400 bg-slate-500/10 border-slate-500/20'
              if (match >= 80) matchColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
              else if (match >= 60) matchColor = 'text-amber-400 bg-amber-500/10 border-amber-500/20'

              const jobSaved = savedJobs.has(job.id || job.source_job_id)

              return (
                <motion.div
                  key={job.source_job_id + idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.4) }}
                  className="p-6 bg-slate-900 border border-slate-850 hover:border-slate-750 transition-all rounded-xl space-y-4 shadow-md flex flex-col justify-between"
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <h3 className="font-extrabold text-white text-base tracking-tight hover:text-indigo-400 transition-colors">
                        {job.title}
                      </h3>
                      <p className="text-sm font-semibold text-slate-300 flex items-center gap-1.5">
                        {job.company}
                        <span className="w-1 h-1 rounded-full bg-slate-600" />
                        <span className="text-xs text-slate-400 uppercase tracking-wide">{job.source}</span>
                      </p>
                    </div>

                    <div className={`px-2.5 py-1 rounded-full border text-xs font-bold shrink-0 ${matchColor}`}>
                      {match}% Match
                    </div>
                  </div>

                  {/* Metadata Chips */}
                  <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {job.location} {job.remote_type && `(${job.remote_type})`}
                    </span>
                    
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5" />
                      {job.salary_disclosed && job.salary_min ? (
                        <span>
                          ${(job.salary_min / 1000).toFixed(0)}k
                          {job.salary_max ? ` - $${(job.salary_max / 1000).toFixed(0)}k` : '+'}
                        </span>
                      ) : (
                        'Salary undisclosed'
                      )}
                    </span>

                    {job.experience_min_years !== null && (
                      <span className="flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5" />
                        {job.experience_min_years}+ yrs experience
                      </span>
                    )}

                    {job.posted_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {job.posted_date}
                      </span>
                    )}
                  </div>

                  {/* Description Snippet */}
                  {job.description_text && (
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 bg-slate-950/40 p-3 rounded-lg border border-white/5">
                      {job.description_text}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 self-end sm:self-auto w-full sm:w-auto">
                    <Button
                      variant="outline"
                      onClick={() => handleSaveJob(job)}
                      disabled={jobSaved}
                      className="border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-900 text-xs py-5 flex items-center justify-center gap-2 cursor-pointer flex-1 sm:flex-none"
                    >
                      {jobSaved ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          Save for later
                        </>
                      )}
                    </Button>
                    <Button 
                      onClick={() => handleApplyClick(job)}
                      className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-5 flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-indigo-600/10 flex-1 sm:flex-none"
                    >
                      Apply Direct
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </motion.div>
              )
            })
          ) : hasSearched ? (
            <div className="p-12 border border-slate-850 rounded-xl text-center bg-slate-900/40 space-y-4">
              <div className="w-12 h-12 rounded-full border border-slate-800 bg-slate-950 flex items-center justify-center text-slate-500 mx-auto">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-white font-bold text-sm">No results match your search</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Try adjusting your filters, searching for broader terms, or updating your resume skills to find more job postings.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-12 border border-slate-850 rounded-xl text-center bg-slate-900/40 space-y-4">
              <div className="w-12 h-12 rounded-full border border-slate-800 bg-slate-950 flex items-center justify-center text-slate-500 mx-auto">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-white font-bold text-sm">Find Your Job Matches</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Enter keywords or use your pre-filled search term derived from your active resume profile.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
