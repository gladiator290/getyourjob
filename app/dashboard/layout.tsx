'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { 
  LayoutDashboard, 
  FileText, 
  Search, 
  FileCheck, 
  Edit, 
  Mail, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  User, 
  Briefcase
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()
  
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userName, setUserName] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    async function getUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email ?? '')
        setUserName(user.user_metadata?.name ?? user.email?.split('@')[0] ?? '')
      }
    }
    getUser()
  }, [supabase])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/auth')
    router.refresh()
  }

  const menuItems = [
    { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Resume Intel', href: '/dashboard/resume', icon: FileText },
    { name: 'Live Job Search', href: '/dashboard/search', icon: Search },
    { name: 'Applications Sheet', href: '/dashboard/applications', icon: FileCheck },
    { name: 'AI Resume Builder', href: '/dashboard/builder', icon: Edit },
    { name: 'HR Outreach', href: '/dashboard/outreach', icon: Mail },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 border-r border-slate-800 shrink-0">
        {/* Brand */}
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Briefcase className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-lg bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-300">
            GetYourJob
          </span>
        </div>

        {/* User Card */}
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-950/40 border border-white/5">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center text-white font-bold text-sm shadow-md">
              {userName ? userName[0].toUpperCase() : 'U'}
            </div>
            <div className="overflow-hidden">
              <h4 className="text-sm font-semibold truncate text-white">{userName || 'Loading...'}</h4>
              <p className="text-xs text-slate-400 truncate">{userEmail || '...'}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon
            return (
              <a
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group ${
                  isActive 
                    ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 font-semibold' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
                {item.name}
              </a>
            )
          })}
        </nav>

        {/* Logout Footer */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium text-slate-400 hover:text-white rounded-lg hover:bg-rose-500/10 hover:text-rose-400 transition-all duration-200 group cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-400" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden h-16 flex items-center justify-between px-4 bg-slate-900 border-b border-slate-800 z-30 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Briefcase className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-lg text-white">GetYourJob</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-slate-400 hover:text-white cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </Button>
      </header>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="absolute top-16 left-0 right-0 bg-slate-900 border-b border-slate-800 p-4 shadow-2xl z-20 flex flex-col md:hidden"
          >
            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-950/60 border border-white/5 mb-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center text-white font-bold shadow-md">
                {userName ? userName[0].toUpperCase() : 'U'}
              </div>
              <div className="overflow-hidden">
                <h4 className="text-sm font-semibold truncate text-white">{userName || 'Loading...'}</h4>
                <p className="text-xs text-slate-400 truncate">{userEmail || '...'}</p>
              </div>
            </div>
            
            <nav className="space-y-1 mb-4">
              {menuItems.map((item) => {
                const isActive = pathname === item.href
                const Icon = item.icon
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      isActive 
                        ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.name}
                  </a>
                )
              })}
            </nav>

            <button
              onClick={() => {
                setMobileMenuOpen(false)
                handleSignOut()
              }}
              className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-x-hidden min-h-[calc(100vh-4rem)] md:min-h-screen">
        <header className="hidden md:flex h-16 items-center justify-between px-8 border-b border-slate-900 bg-slate-950/20 backdrop-blur-sm z-10 shrink-0">
          <h2 className="font-semibold text-lg text-slate-200">
            {menuItems.find(item => item.href === pathname)?.name || 'Overview'}
          </h2>
          <div className="flex items-center gap-4 text-sm text-slate-400">
            <span>Free Access Active</span>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
          </div>
        </header>
        
        <div className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
