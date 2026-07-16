'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { 
  Briefcase, 
  ArrowRight, 
  ShieldCheck, 
  Zap, 
  Sparkles, 
  UploadCloud, 
  Search, 
  Mail, 
  FileCheck, 
  HelpCircle, 
  Lock, 
  Star 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

export default function Home() {
  const [waitlistEmail, setWaitlistEmail] = useState('')
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false)
  const [activeFaq, setActiveFaq] = useState<number | null>(null)

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (waitlistEmail.trim()) {
      setWaitlistSubmitted(true)
      setWaitlistEmail('')
    }
  }

  const features = [
    {
      icon: UploadCloud,
      title: 'Resume Parsing & Keywords',
      desc: 'Upload your resume once. Our AI extracts skills, job titles, and experiences without using hardcoded lists.',
      color: 'text-indigo-400 bg-indigo-500/10'
    },
    {
      icon: Search,
      title: 'Live Job Discovery',
      desc: 'Index real-time listings aggregated from corporate job boards. Never see outdated or fake filler postings.',
      color: 'text-violet-400 bg-violet-500/10'
    },
    {
      icon: Sparkles,
      title: 'AI Resume Tailoring',
      desc: 'Optimize your resume summary, achievement bullets, and skills specifically matching a target job description.',
      color: 'text-fuchsia-400 bg-fuchsia-500/10'
    },
    {
      icon: Mail,
      title: 'Compliant HR Outreach',
      desc: 'Verify recruiter email servers via MX lookup, draft custom context-aware emails, and send securely from your account.',
      color: 'text-rose-400 bg-rose-500/10'
    },
    {
      icon: FileCheck,
      title: 'Centralized Applications',
      desc: 'Track and manage every application, login portal, and status update inside a secure in-app Applications Sheet.',
      color: 'text-emerald-400 bg-emerald-500/10'
    },
    {
      icon: Lock,
      title: 'Zero-Knowledge Vault',
      desc: 'Store your job portal credentials locally using client-side AES-256-GCM encryption. Decrypt only with user consent.',
      color: 'text-blue-400 bg-blue-500/10'
    }
  ]

  const steps = [
    {
      num: '01',
      title: 'Upload Resume',
      desc: 'Upload your PDF/DOCX. Our parser extracts and structures your true career profile details.'
    },
    {
      num: '02',
      title: 'Search & Match',
      desc: 'Find live openings evaluated by our 5-factor relevance scoring engine against your exact skills.'
    },
    {
      num: '03',
      title: 'Tailor Resume',
      desc: 'Iteratively adjust achievements and layout to fit the job description without fabricating experience.'
    },
    {
      num: '04',
      title: 'Track & Apply',
      desc: 'Log and monitor statuses on your tabular sheet. Launch assisted-apply or direct-submit routes.'
    }
  ]

  const faqs = [
    {
      q: 'Do you store my resume details?',
      a: 'Yes, resume data is stored securely. Highly sensitive PII (Name, Email, Phone, Location) is encrypted using AES-256-GCM before reaching the database, keeping it protected at rest.'
    },
    {
      q: 'Do you send emails on my behalf without asking?',
      a: 'Absolutely not. We enforce a strict consent-first policy. Emails are composed as drafts and require explicit human review and click-to-send validation. Nothing is sent automatically in the background.'
    },
    {
      q: 'Is GetYourJob free forever?',
      a: 'Yes! Core features (parsing, searching, credential vault, sheet logs, and basic AI tailoring) are completely free. We will introduce premium subscription tiers later for heavy users with larger limits.'
    },
    {
      q: 'How does the ATS matching work?',
      a: 'We evaluate job compatibility using a weighted checklist: Keyword match (35%), formatting checks (25%), section completeness (15%), quantified achievements (15%), and page length fit (10%).'
    }
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden relative selection:bg-indigo-500/30 selection:text-white">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-5%] w-[800px] h-[800px] rounded-full bg-indigo-600/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[800px] h-[800px] rounded-full bg-violet-600/10 blur-[130px] pointer-events-none" />

      {/* Top Header */}
      <header className="h-20 w-full max-w-7xl mx-auto px-6 flex items-center justify-between border-b border-white/5 relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Briefcase className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-xl text-white tracking-tight">GetYourJob</span>
        </div>
        <Link href="/auth">
          <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-white/5 font-semibold text-sm cursor-pointer">
            Sign In
          </Button>
        </Link>
      </header>

      {/* Main Body Content */}
      <main className="flex-1 max-w-7xl mx-auto px-6 py-12 relative z-10 w-full space-y-32">
        
        {/* HERO SECTION */}
        <section className="text-center max-w-4xl mx-auto py-12 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-semibold uppercase tracking-wide mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            The AI Job Search Partner
          </div>
          
          <h1 className="text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.1] max-w-3xl">
            Upload once. Get matched, <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-400">
              apply, and track — for real.
            </span>
          </h1>
          
          <p className="mt-6 text-base md:text-lg text-slate-400 max-w-2xl leading-relaxed">
            Unlock standard resume parsing, live ATS score matches, automated HR outreach, and a centralized applications sheet. Compliant, secure, and developer-friendly.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center w-full max-w-sm sm:max-w-none">
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto py-6 px-8 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg shadow-lg hover:shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 group cursor-pointer text-sm">
                Enter Workspace
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>

          {/* Small Trust Grid */}
          <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-3xl text-left border-t border-white/5 pt-12">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-indigo-400">
                <Zap className="w-4 h-4" />
                <h4 className="font-bold text-white text-sm">Real-time Matching</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Scan live job listings indexed and de-duplicated daily from verified corporate pages.
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-violet-400">
                <ShieldCheck className="w-4 h-4" />
                <h4 className="font-bold text-white text-sm">Consent First</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                No shadow emails or background runs. Every outreach flow requires explicit preview and approval.
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-fuchsia-400 font-semibold">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                <h4 className="font-bold text-white text-sm">Free Launch Active</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                All core features unlocked with dormant billing limits during public beta.
              </p>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS SECTION */}
        <section className="space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">How It Works</h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              Follow our four-step pipeline to structure, match, customize, and submit your applications.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step) => (
              <div key={step.num} className="p-6 bg-slate-900/60 border border-slate-800/80 rounded-xl relative overflow-hidden group hover:border-indigo-500/20 transition-colors">
                <div className="absolute top-4 right-4 text-4xl font-black text-slate-800/30 group-hover:text-indigo-500/10 transition-colors">{step.num}</div>
                <h3 className="font-bold text-white text-sm mb-2 mt-4 relative z-10">{step.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed relative z-10">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURES GRID SECTION */}
        <section className="space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Features Built for Compliance</h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              GetYourJob is built on absolute transparency. No scrapers or fake data.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat) => {
              const IconComponent = feat.icon
              return (
                <div key={feat.title} className="p-6 bg-slate-900 border border-slate-850 rounded-xl space-y-4 shadow-sm hover:border-slate-800 transition-colors">
                  <div className={`p-2.5 rounded-lg w-fit ${feat.color}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-sm">{feat.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* PRICING SECTION (COMING SOON WAITLIST) */}
        <section className="p-8 md:p-12 bg-gradient-to-br from-indigo-950/20 via-slate-900/40 to-slate-900 border border-indigo-500/10 rounded-2xl max-w-4xl mx-auto shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-indigo-600/5 blur-[80px] pointer-events-none" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs text-indigo-400 font-bold bg-indigo-500/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                <Star className="w-3.5 h-3.5 fill-current" />
                Launch Special
              </div>
              <h2 className="text-3xl font-extrabold text-white tracking-tight">Pricing & Tiers</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Currently, all signed-up users are granted full <strong>Pro-access</strong> (₹0) during the public launch beta. We track usage limits transparently to help model future limits.
              </p>
              <div className="pt-2">
                <div className="text-white font-bold text-sm">Free Tier Beta (Current):</div>
                <div className="text-slate-400 text-xs mt-1">Unlimited checks, up to 30 HR emails/day, 1 active profile setup.</div>
              </div>
            </div>
            
            <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
              <h3 className="font-extrabold text-white text-sm">Pro Waitlist</h3>
              <p className="text-xs text-slate-400">Join the waitlist to receive updates on premium models, priority AI rewrites, and billing launch dates.</p>
              
              {waitlistSubmitted ? (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs font-semibold text-center">
                  Success! You have been added to the waitlist.
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="space-y-3">
                  <input 
                    type="email" 
                    placeholder="Enter your email" 
                    required
                    value={waitlistEmail}
                    onChange={(e) => setWaitlistEmail(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <Button type="submit" className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg cursor-pointer">
                    Join Waitlist
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Frequently Asked Questions</h2>
            <p className="text-slate-400 text-sm">Answers to key security, transparency, and operational questions.</p>
          </div>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div 
                key={index} 
                className="bg-slate-900 border border-slate-850 rounded-xl overflow-hidden cursor-pointer"
                onClick={() => setActiveFaq(activeFaq === index ? null : index)}
              >
                <div className="p-5 flex items-center justify-between text-white font-bold text-sm hover:text-indigo-400 transition-colors">
                  <span>{faq.q}</span>
                  <span className="text-slate-500 text-xs">{activeFaq === index ? '−' : '+'}</span>
                </div>
                <AnimatePresence>
                  {activeFaq === index && (
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-5 pt-0 text-xs text-slate-400 leading-relaxed border-t border-slate-850 bg-slate-900/40">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="w-full border-t border-white/5 bg-slate-950 py-8 mt-20 relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-indigo-600 flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-extrabold text-sm text-white">GetYourJob</span>
          </div>
          <p className="text-[11px] text-slate-500">
            &copy; {new Date().getFullYear()} GetYourJob. Built for automated compliant job seeking. Contact support at support@getyourjob.io
          </p>
          <div className="flex gap-4 text-[11px] text-slate-400">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
