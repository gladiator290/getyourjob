'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import PendingApplicationsNudge from '@/components/PendingApplicationsNudge'
import { 
  FileText, 
  Search, 
  FileCheck, 
  Mail, 
  UploadCloud, 
  ArrowRight,
  TrendingUp,
  Sparkles,
  ChevronRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'

export default function DashboardPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [stats, setStats] = useState({
    resumes: 0,
    jobsMatched: 0,
    applications: 0,
    emailsSent: 0
  })
  const [loading, setLoading] = useState(true)
  const [userName, setUserName] = useState('')

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUserName(user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'User')
          
          // Get counts of records
          const [resumesRes, appsRes, emailsRes] = await Promise.all([
            supabase.from('resume_profiles').select('id', { count: 'exact', head: true }),
            supabase.from('applications').select('id', { count: 'exact', head: true }),
            supabase.from('outreach_emails').select('id', { count: 'exact', head: true })
          ])

          setStats({
            resumes: resumesRes.count || 0,
            jobsMatched: 0, // Will be driven by matches in Batch 3
            applications: appsRes.count || 0,
            emailsSent: emailsRes.count || 0
          })
        }
      } catch (error) {
        console.error('Error loading dashboard stats:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadDashboardData()
  }, [supabase])

  const quickActions = [
    {
      title: 'Parse Your Resume',
      description: 'Upload your PDF or DOCX resume to extract keywords and structured details.',
      href: '/dashboard/resume',
      icon: FileText,
      color: 'from-blue-600 to-indigo-600',
      actionText: 'Upload Resume'
    },
    {
      title: 'Search Matches',
      description: 'Find real-time job openings that match your skills, ranked by ATS compatibility.',
      href: '/dashboard/search',
      icon: Search,
      color: 'from-indigo-600 to-violet-600',
      actionText: 'Find Jobs'
    },
    {
      title: 'AI Resume Tailoring',
      description: 'Generate customized resume variants matched strictly to target job listings.',
      href: '/dashboard/builder',
      icon: Sparkles,
      color: 'from-violet-600 to-fuchsia-600',
      actionText: 'Tailor Resume'
    },
    {
      title: 'Auto Outreach',
      description: 'Discover verified HR contacts and initiate reviewed outreach emails.',
      href: '/dashboard/outreach',
      icon: Mail,
      color: 'from-fuchsia-600 to-rose-600',
      actionText: 'Configure Outreach'
    }
  ]

  const statsItems = [
    { name: 'Resumes Extracted', value: stats.resumes, icon: FileText, color: 'text-blue-500 bg-blue-500/10' },
    { name: 'Active Job Matches', value: stats.jobsMatched, icon: Search, color: 'text-indigo-500 bg-indigo-500/10' },
    { name: 'Applications Tracked', value: stats.applications, icon: FileCheck, color: 'text-violet-500 bg-violet-500/10' },
    { name: 'Outreach Emails Sent', value: stats.emailsSent, icon: Mail, color: 'text-fuchsia-500 bg-fuchsia-500/10' }
  ]

  return (
    <div className="space-y-8">
      {/* Welcome Hero */}
      <div className="relative rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-slate-900 to-indigo-950/40 p-6 md:p-8 overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full bg-indigo-600/10 blur-[80px] pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              Hello, {userName || 'there'}! <span className="animate-bounce">👋</span>
            </h1>
            <p className="text-slate-400 max-w-xl text-sm leading-relaxed">
              Welcome to your GetYourJob workspace. Get started by uploading your resume. We will scan your skills, search matched jobs, and track all your applications.
            </p>
          </div>
          <div className="shrink-0">
            <Button
              onClick={() => router.push('/dashboard/resume')}
              className="py-5 px-6 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg shadow-lg hover:shadow-indigo-500/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              Upload Your Resume
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsItems.map((item, idx) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.05 }}
            className="p-5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between shadow-md"
          >
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">{item.name}</span>
              <h3 className="text-2xl font-bold text-white tracking-tight">
                {loading ? (
                  <div className="w-10 h-6 bg-slate-800 animate-pulse rounded" />
                ) : (
                  item.value
                )}
              </h3>
            </div>
            <div className={`p-3 rounded-lg ${item.color}`}>
              <item.icon className="w-5 h-5" />
            </div>
          </motion.div>
        ))}
      </div>

      <PendingApplicationsNudge />

      {/* Main Layout Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Actions */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight mb-4">Quick Setup Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {quickActions.map((action, idx) => {
                const Icon = action.icon
                return (
                  <motion.div
                    key={action.title}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                    className="p-5 bg-slate-900 border border-slate-800 rounded-xl flex flex-col justify-between h-48 shadow-md hover:border-slate-700 transition-colors group"
                  >
                    <div>
                      <div className="flex items-center gap-2.5 mb-3">
                        <div className={`p-2 rounded-lg bg-gradient-to-br ${action.color} text-white`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <h4 className="font-semibold text-white group-hover:text-indigo-400 transition-colors text-sm">{action.title}</h4>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{action.description}</p>
                    </div>
                    <a
                      href={action.href}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 group-hover:translate-x-0.5 transition-all mt-4"
                    >
                      {action.actionText}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </a>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Column - Status Panel / Feed */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight mb-4">Recent Activity</h3>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md flex flex-col items-center justify-center text-center h-[25rem]">
              <div className="w-12 h-12 rounded-full border border-slate-800 flex items-center justify-center text-slate-500 bg-slate-950 mb-3.5">
                <FileCheck className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-sm">Honest Zero Activity</h4>
              <p className="text-xs text-slate-400 mt-1.5 max-w-[15rem] leading-relaxed">
                No recent activity logged yet. Your parses, matches, and logs will show up here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
