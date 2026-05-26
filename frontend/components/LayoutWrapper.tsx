'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  FlaskConical, 
  Tags, 
  Wheat, 
  Target, 
  BookMarked,
  Menu,
  X,
  Activity,
  Heart
} from 'lucide-react'
import { Toaster } from '@/components/ui/sonner'
import { api } from '@/lib/api'

interface LayoutWrapperProps {
  children: React.ReactNode
}

export default function LayoutWrapper({ children }: LayoutWrapperProps) {
  const pathname = usePathname()
  const [isServerOnline, setIsServerOnline] = useState<boolean>(true)
  const [checkingServer, setCheckingServer] = useState<boolean>(false)

  // Periodic API health check
  useEffect(() => {
    const checkHealth = async () => {
      setCheckingServer(true)
      const online = await api.checkHealth()
      setIsServerOnline(online)
      setCheckingServer(false)
    }

    checkHealth()
    const timer = setInterval(checkHealth, 10000) // check every 10 seconds
    return () => clearInterval(timer)
  }, [])

  const navItems = [
    { name: 'Formula Builder', href: '/formula', icon: FlaskConical },
    { name: 'Prices', href: '/prices', icon: Tags },
    { name: 'Ingredients', href: '/ingredients', icon: Wheat },
    { name: 'Targets', href: '/targets', icon: Target },
    { name: 'Saved Formulas', href: '/saved', icon: BookMarked },
  ]

  return (
    <div className="flex h-screen bg-[#fafaf9] overflow-hidden text-neutral-800 font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-neutral-200/80 shrink-0">
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-neutral-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
              <Wheat className="h-5 w-5 animate-pulse" />
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent">
              FeedFormulator
            </span>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-neutral-500 hover:text-emerald-600 hover:bg-emerald-50/50'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110 ${
                  isActive ? 'text-white' : 'text-neutral-400 group-hover:text-emerald-500'
                }`} />
                {item.name}
              </Link>
            )
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50/50">
          <div className="flex items-center justify-between px-2 text-xs">
            <span className="text-neutral-400 font-medium flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5" />
              API Status:
            </span>
            <span className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full ${
              isServerOnline 
                ? 'bg-emerald-50 text-emerald-700' 
                : 'bg-red-50 text-red-700 animate-pulse'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${isServerOnline ? 'bg-emerald-500' : 'bg-red-500'}`} />
              {isServerOnline ? 'Connected' : 'Offline'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        {/* Mobile Header Banner */}
        <header className="md:hidden h-14 flex items-center justify-between px-6 bg-white border-b border-neutral-200 shrink-0">
          <div className="flex items-center gap-2">
            <Wheat className="h-5 w-5 text-emerald-600" />
            <span className="font-extrabold text-lg tracking-tight text-emerald-700">
              FeedFormulator
            </span>
          </div>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
            isServerOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600 animate-pulse'
          }`}>
            {isServerOnline ? 'Online' : 'Offline'}
          </span>
        </header>

        {/* Dynamic App Screens */}
        <main className="flex-1 overflow-y-auto px-4 py-6 md:p-8 pb-20 md:pb-8">
          {/* Offline Notification Banner */}
          {!isServerOnline && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800 text-sm font-semibold shadow-sm animate-bounce">
              <Activity className="h-5 w-5 animate-pulse text-rose-600" />
              <span>Calculation server offline — check that the backend is running on port 8000</span>
            </div>
          )}
          
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-neutral-200/80 flex items-center justify-around px-2 z-50 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all duration-200 ${
                  isActive ? 'text-emerald-600' : 'text-neutral-400 hover:text-emerald-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-extrabold tracking-tight">
                  {item.name.split(' ')[0]}
                </span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Global Toast Provider */}
      <Toaster position="top-right" richColors />
    </div>
  )
}
