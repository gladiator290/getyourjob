'use client'

import React, { useState, useEffect } from 'react'
import { Check, X, Trash2, AlertCircle, HelpCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface PendingApp {
  id: string
  portal_name: string
  application_link: string
  job_listings?: {
    title: string
    company: string
  }
}

export default function PendingApplicationsNudge() {
  const [pending, setPending] = useState<PendingApp[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPending = async () => {
    try {
      const res = await fetch('/api/applications/get')
      const json = await res.json()
      if (json.data) {
        // Filter for Applied — pending confirmation
        const filtered = json.data.filter(
          (app: any) => app.status === 'Applied — pending confirmation'
        )
        setPending(filtered)
      }
    } catch (err) {
      console.error('Failed to load pending applications:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPending()
  }, [])

  const handleConfirm = async (id: string, confirmed: boolean) => {
    try {
      if (confirmed) {
        // Update status to 'applied'
        const res = await fetch('/api/applications/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id,
            status: 'applied'
          })
        })
        if (res.ok) {
          setPending(prev => prev.filter(app => app.id !== id))
        }
      } else {
        // Delete application row (since they clicked No, they didn't apply)
        const res = await fetch('/api/applications/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id })
        })
        if (res.ok) {
          setPending(prev => prev.filter(app => app.id !== id))
        }
      }
    } catch (err) {
      console.error('Failed to update pending application status:', err)
    }
  }

  if (loading || pending.length === 0) return null

  return (
    <div className="space-y-3">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
        <HelpCircle className="w-3.5 h-3.5 text-indigo-400" /> Pending Application Verifications
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AnimatePresence>
          {pending.map((app) => {
            const title = app.job_listings?.title || 'Job Position'
            const company = app.job_listings?.company || 'Company'
            
            return (
              <motion.div
                key={app.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-4 bg-slate-900 border border-indigo-500/20 rounded-xl flex flex-col justify-between space-y-3 shadow-md"
              >
                <div>
                  <h4 className="font-semibold text-white text-sm truncate">{title}</h4>
                  <p className="text-xs text-slate-400 truncate">{company} &bull; {app.portal_name || 'Direct Apply'}</p>
                  <p className="text-[10px] text-indigo-300 mt-2 leading-relaxed bg-indigo-950/40 p-2 rounded border border-indigo-500/10">
                    You opened this job page. Did you complete the application?
                  </p>
                </div>
                
                <div className="flex gap-2 justify-end">
                  <Button
                    onClick={() => handleConfirm(app.id, false)}
                    size="sm"
                    variant="ghost"
                    className="text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-xs py-1 px-3 cursor-pointer"
                  >
                    No, Cancel
                  </Button>
                  <Button
                    onClick={() => handleConfirm(app.id, true)}
                    size="sm"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-1 px-3 flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    Yes, Applied
                  </Button>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
