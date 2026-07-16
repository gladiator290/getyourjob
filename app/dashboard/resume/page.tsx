'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { 
  UploadCloud, 
  FileText, 
  Trash2, 
  Plus, 
  Save, 
  AlertCircle, 
  CheckCircle,
  Briefcase,
  GraduationCap,
  Award,
  User,
  Tags,
  RefreshCw,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface JobTitle {
  title: string
  company: string
  start_date: string | null
  end_date: string | null
}

interface EducationItem {
  degree: string
  institution: string
  year: number | null
}

interface ResumeProfile {
  id?: string
  full_name: string
  email: string
  phone: string | null
  location: string | null
  total_experience_years: number
  skills: string[]
  soft_skills?: string[] // Added soft skills per Ch.3.4
  job_titles: JobTitle[]
  education: EducationItem[]
  certifications: string[]
  summary_text: string | null
  raw_text?: string
}

export default function ResumePage() {
  const router = useRouter()
  
  // States
  const [profile, setProfile] = useState<ResumeProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [parsingStep, setParsingStep] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [warningMessage, setWarningMessage] = useState<string | null>(null)

  // Sub-input states for adding items
  const [newSkill, setNewSkill] = useState('')
  const [newSoftSkill, setNewSoftSkill] = useState('')
  const [newCert, setNewCert] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Fetch existing profile on mount
  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch('/api/resume/get')
        const json = await res.json()
        if (json.data) {
          // Separate soft skills if any, or default
          const skills = json.data.skills || []
          const softSkills = json.data.soft_skills || []
          
          setProfile({
            ...json.data,
            skills,
            soft_skills: softSkills
          })
        }
      } catch (err) {
        console.error('Failed to load profile:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [])

  // Drag & drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0])
    }
  }

  // Handle actual file upload and calling parsing API
  const handleFileUpload = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== 'pdf' && ext !== 'docx') {
      setErrorMessage('Please upload a PDF or DOCX file.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please upload a file under 5MB.`)
      return
    }

    setUploading(true)
    setErrorMessage(null)
    setWarningMessage(null)
    setSuccessMessage(null)

    // Dynamic steps simulation
    const steps = [
      'Uploading resume file...',
      'Extracting document text...',
      'Running AI structured parsing engine...',
      'Formatting profile details...'
    ]

    let stepIdx = 0
    setParsingStep(steps[0])
    const interval = setInterval(() => {
      if (stepIdx < steps.length - 1) {
        stepIdx++
        setParsingStep(steps[stepIdx])
      }
    }, 2500)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/resume/parse', {
        method: 'POST',
        body: formData
      })

      const data = await res.json()
      clearInterval(interval)

      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to parse resume.')
      }

      if (data.warning) {
        setWarningMessage(data.warning)
      }

      // Populate parsed profile details
      // Attempt basic separation of soft skills from keywords (heuristic)
      const extractedSkills = data.skills || []
      const softSkillKeywords = ['communication', 'leadership', 'agile', 'management', 'teamwork', 'organization', 'creativity', 'problem solving', 'collaboration']
      
      const technical: string[] = []
      const soft: string[] = []

      extractedSkills.forEach((s: string) => {
        const lower = s.toLowerCase()
        if (softSkillKeywords.some(keyword => lower.includes(keyword))) {
          soft.push(s)
        } else {
          technical.push(s)
        }
      })

      setProfile({
        id: profile?.id, // Keep old ID if replacing
        full_name: data.full_name || '',
        email: data.email || '',
        phone: data.phone || null,
        location: data.location || null,
        total_experience_years: data.total_experience_years || 0,
        skills: technical,
        soft_skills: soft,
        job_titles: data.job_titles || [],
        education: data.education || [],
        certifications: data.certifications || [],
        summary_text: data.summary_text || null,
        raw_text: data.raw_text || ''
      })
      setSuccessMessage('Resume parsed successfully! Please review details below.')

    } catch (err: any) {
      clearInterval(interval)
      setErrorMessage(err.message || 'An error occurred during resume parsing.')
    } finally {
      setUploading(false)
    }
  }

  // Save parsed/edited profile
  const handleSaveProfile = async () => {
    if (!profile) return
    setLoading(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      // Re-merge soft skills into standard skills array or API payloads
      const mergedSkills = [...(profile.skills || []), ...(profile.soft_skills || [])]
      
      const res = await fetch('/api/resume/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...profile,
          skills: mergedSkills,
          // Store raw soft_skills list as custom JSON or meta downstream if needed
        })
      })

      const data = await res.json()
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to save profile.')
      }

      setSuccessMessage('Profile saved successfully to Supabase!')
      // Refresh current profile data
      if (data.data) {
        setProfile(profile)
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred while saving.')
    } finally {
      setLoading(false)
    }
  }

  // Helper mutations for list fields
  const addSkill = (type: 'tech' | 'soft') => {
    if (type === 'tech' && newSkill.trim() && profile) {
      if (!profile.skills.includes(newSkill.trim())) {
        setProfile({ ...profile, skills: [...profile.skills, newSkill.trim()] })
      }
      setNewSkill('')
    } else if (type === 'soft' && newSoftSkill.trim() && profile) {
      const softs = profile.soft_skills || []
      if (!softs.includes(newSoftSkill.trim())) {
        setProfile({ ...profile, soft_skills: [...softs, newSoftSkill.trim()] })
      }
      setNewSoftSkill('')
    }
  }

  const removeSkill = (skill: string, type: 'tech' | 'soft') => {
    if (!profile) return
    if (type === 'tech') {
      setProfile({ ...profile, skills: profile.skills.filter(s => s !== skill) })
    } else {
      const softs = profile.soft_skills || []
      setProfile({ ...profile, soft_skills: softs.filter(s => s !== skill) })
    }
  }

  const addCert = () => {
    if (newCert.trim() && profile) {
      if (!profile.certifications.includes(newCert.trim())) {
        setProfile({ ...profile, certifications: [...profile.certifications, newCert.trim()] })
      }
      setNewCert('')
    }
  }

  const removeCert = (cert: string) => {
    if (!profile) return
    setProfile({ ...profile, certifications: profile.certifications.filter(c => c !== cert) })
  }

  const addJob = () => {
    if (!profile) return
    const newJob: JobTitle = { title: '', company: '', start_date: '', end_date: '' }
    setProfile({ ...profile, job_titles: [...profile.job_titles, newJob] })
  }

  const updateJob = (idx: number, field: keyof JobTitle, val: string | null) => {
    if (!profile) return
    const updatedJobs = [...profile.job_titles]
    updatedJobs[idx] = { ...updatedJobs[idx], [field]: val } as JobTitle
    setProfile({ ...profile, job_titles: updatedJobs })
  }

  const removeJob = (idx: number) => {
    if (!profile) return
    setProfile({ ...profile, job_titles: profile.job_titles.filter((_, i) => i !== idx) })
  }

  const addEducation = () => {
    if (!profile) return
    const newEdu: EducationItem = { degree: '', institution: '', year: null }
    setProfile({ ...profile, education: [...profile.education, newEdu] })
  }

  const updateEducation = (idx: number, field: keyof EducationItem, val: any) => {
    if (!profile) return
    const updatedEdu = [...profile.education]
    updatedEdu[idx] = { ...updatedEdu[idx], [field]: val }
    setProfile({ ...profile, education: updatedEdu })
  }

  const removeEducation = (idx: number) => {
    if (!profile) return
    setProfile({ ...profile, education: profile.education.filter((_, i) => i !== idx) })
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <RefreshCw className="w-10 h-10 text-indigo-500 animate-spin" />
        <p className="text-slate-400 text-sm">Loading resume profile...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Resume Intelligence</h1>
          <p className="text-sm text-slate-400">Extract skills, build query variants, and tailormake your ATS resume.</p>
        </div>
        {profile && (
          <Button
            onClick={handleSaveProfile}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-5 rounded-lg flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/20 transition-all self-start md:self-auto"
          >
            <Save className="w-4 h-4" />
            Save Profile
          </Button>
        )}
      </div>

      {/* Messages */}
      <AnimatePresence mode="wait">
        {errorMessage && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="p-4 border border-rose-500/30 bg-rose-500/10 text-rose-300 rounded-xl flex gap-3 items-start text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{errorMessage}</p>
          </motion.div>
        )}
        {successMessage && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="p-4 border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 rounded-xl flex gap-3 items-start text-sm">
            <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{successMessage}</p>
          </motion.div>
        )}
        {warningMessage && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="p-4 border border-amber-500/30 bg-amber-500/10 text-amber-300 rounded-xl flex gap-3 items-start text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{warningMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Drag-and-drop Block */}
      {(!profile || uploading) && (
        <div 
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all ${
            dragActive ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-800 bg-slate-900/40'
          } relative overflow-hidden`}
        >
          {uploading ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-4">
              <RefreshCw className="w-12 h-12 text-indigo-500 animate-spin" />
              <h3 className="text-lg font-bold text-white tracking-tight">Processing Resume...</h3>
              <p className="text-xs text-indigo-300 font-medium px-4 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 animate-pulse">
                {parsingStep}
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-400 shadow-md">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white tracking-tight">Drag and drop your resume</h3>
                <p className="text-xs text-slate-400 max-w-sm">Support PDF and DOCX text-based resumes up to 5MB.</p>
              </div>
              <div>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,.docx"
                  className="hidden" 
                />
                <Button 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 px-6 rounded-lg cursor-pointer shadow-lg shadow-indigo-600/20"
                >
                  Select File
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Review Form */}
      {profile && !uploading && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          {/* Left Column: Core profile details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2 mb-2">
                <User className="w-4 h-4" /> Basic Information
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Full Name</label>
                  <input
                    type="text"
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email Address</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Phone Number</label>
                  <input
                    type="text"
                    value={profile.phone || ''}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value || null })}
                    placeholder="Not specified"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Location / City</label>
                  <input
                    type="text"
                    value={profile.location || ''}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value || null })}
                    placeholder="City, Country"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1 pt-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Summary</label>
                <textarea
                  value={profile.summary_text || ''}
                  onChange={(e) => setProfile({ ...profile, summary_text: e.target.value || null })}
                  rows={4}
                  placeholder="Professional summary..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
                />
              </div>
            </div>

            {/* Work History */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                  <Briefcase className="w-4 h-4" /> Work Experience
                </h3>
                <Button 
                  onClick={addJob}
                  variant="outline" 
                  size="sm"
                  className="border-indigo-500/30 text-indigo-400 hover:text-white hover:bg-indigo-600/10 cursor-pointer text-xs"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Experience
                </Button>
              </div>

              <div className="space-y-4">
                {profile.job_titles.map((job, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-slate-950 border border-slate-850 relative space-y-3">
                    <button 
                      onClick={() => removeJob(idx)}
                      className="absolute right-3 top-3 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-8">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Job Title</label>
                        <input
                          type="text"
                          value={job.title}
                          onChange={(e) => updateJob(idx, 'title', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-750 text-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Company</label>
                        <input
                          type="text"
                          value={job.company}
                          onChange={(e) => updateJob(idx, 'company', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-750 text-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Start Date</label>
                        <input
                          type="text"
                          value={job.start_date || ''}
                          placeholder="YYYY-MM"
                          onChange={(e) => updateJob(idx, 'start_date', e.target.value || null)}
                          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-750 text-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">End Date</label>
                        <input
                          type="text"
                          value={job.end_date || ''}
                          placeholder="YYYY-MM or present"
                          onChange={(e) => updateJob(idx, 'end_date', e.target.value || null)}
                          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-750 text-white text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {profile.job_titles.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-4">No work experience listed yet.</p>
                )}
              </div>
            </div>

            {/* Education */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" /> Education
                </h3>
                <Button 
                  onClick={addEducation}
                  variant="outline" 
                  size="sm"
                  className="border-indigo-500/30 text-indigo-400 hover:text-white hover:bg-indigo-600/10 cursor-pointer text-xs"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Education
                </Button>
              </div>

              <div className="space-y-4">
                {profile.education.map((edu, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-slate-950 border border-slate-850 relative space-y-3">
                    <button 
                      onClick={() => removeEducation(idx)}
                      className="absolute right-3 top-3 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pr-8">
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Degree / Program</label>
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-750 text-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Graduation Year</label>
                        <input
                          type="number"
                          value={edu.year || ''}
                          placeholder="YYYY"
                          onChange={(e) => updateEducation(idx, 'year', e.target.value ? Number(e.target.value) : null)}
                          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-750 text-white text-xs"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-3">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">School / University</label>
                        <input
                          type="text"
                          value={edu.institution}
                          onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-750 text-white text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {profile.education.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-4">No education details listed yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Chips (Skills, Certifications, Stats) */}
          <div className="space-y-6">
            {/* Technical Skills */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                <Tags className="w-4 h-4" /> Technical Skills
              </h3>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add skill (e.g. React)"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addSkill('tech')}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none"
                />
                <Button 
                  onClick={() => addSkill('tech')}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-500 cursor-pointer text-xs"
                >
                  Add
                </Button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2">
                {profile.skills.map((skill) => (
                  <span 
                    key={skill} 
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs"
                  >
                    {skill}
                    <button 
                      onClick={() => removeSkill(skill, 'tech')}
                      className="text-indigo-400 hover:text-white cursor-pointer ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {profile.skills.length === 0 && (
                  <p className="text-xs text-slate-500">No technical skills listed.</p>
                )}
              </div>
            </div>

            {/* Soft Skills */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                <Tags className="w-4 h-4" /> Soft Skills
              </h3>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add soft skill (e.g. Leadership)"
                  value={newSoftSkill}
                  onChange={(e) => setNewSoftSkill(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addSkill('soft')}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none"
                />
                <Button 
                  onClick={() => addSkill('soft')}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-500 cursor-pointer text-xs"
                >
                  Add
                </Button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2">
                {(profile.soft_skills || []).map((skill) => (
                  <span 
                    key={skill} 
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs"
                  >
                    {skill}
                    <button 
                      onClick={() => removeSkill(skill, 'soft')}
                      className="text-violet-400 hover:text-white cursor-pointer ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {(profile.soft_skills || []).length === 0 && (
                  <p className="text-xs text-slate-500">No soft skills listed.</p>
                )}
              </div>
            </div>

            {/* Certifications */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                <Award className="w-4 h-4" /> Certifications
              </h3>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add certification (e.g. AWS)"
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCert()}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-white text-xs focus:outline-none"
                />
                <Button 
                  onClick={addCert}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-500 cursor-pointer text-xs"
                >
                  Add
                </Button>
              </div>

              <div className="flex flex-col gap-1.5 pt-2">
                {profile.certifications.map((cert) => (
                  <div 
                    key={cert} 
                    className="flex justify-between items-center px-3 py-2 rounded bg-slate-950 border border-slate-850 text-slate-300 text-xs"
                  >
                    <span>{cert}</span>
                    <button 
                      onClick={() => removeCert(cert)}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {profile.certifications.length === 0 && (
                  <p className="text-xs text-slate-500">No certifications listed.</p>
                )}
              </div>
            </div>

            {/* Overwrite panel */}
            <div className="p-4 border border-slate-850 rounded-xl bg-slate-950/40 text-center space-y-3">
              <h4 className="font-semibold text-white text-xs">Want to parse another resume?</h4>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Uploading a new file will auto-populate these fields, allowing you to review before replacing the saved profile.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setProfile(null)}
                className="w-full border-slate-700 hover:bg-slate-850 text-xs text-slate-300 cursor-pointer"
              >
                Upload New File
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
