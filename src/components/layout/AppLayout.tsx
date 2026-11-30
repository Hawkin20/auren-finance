import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'
import { BottomNav } from './BottomNav'
import { QuickRecordModal } from '../ui/QuickRecordModal'
import { LogoutModal } from '../ui/LogoutModal'
import { TrialExpiredPaywall } from '../ui/TrialExpiredPaywall'

export const AppLayout: React.FC = () => {
  const { profile, accountStatus, isAdmin } = useAuth()
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [isQuickRecordOpen, setIsQuickRecordOpen] = useState(false)

  // Check if trial has expired by date
  const isTrialTimeUp = Boolean(
    accountStatus === 'trial_active' &&
    profile?.trial_expires_at &&
    new Date(profile.trial_expires_at).getTime() < Date.now()
  )

  // Admin users are NEVER locked out; regular users lock if expired, suspended, or time is up
  const isLocked = Boolean(
    !isAdmin && (
      accountStatus === 'expired' ||
      accountStatus === 'suspended' ||
      isTrialTimeUp
    )
  )

  return (
    <div className="relative min-h-screen bg-theme-page text-theme-body">
      {/* Underlying App Layout with Blurring when Locked */}
      <div
        className={`flex min-h-screen transition-all duration-300 ${
          isLocked ? 'filter blur-md pointer-events-none select-none max-h-screen overflow-hidden' : ''
        }`}
      >
      {/* Desktop Sidebar */}
      <Sidebar className="hidden lg:flex" />

      {/* Mobile Drawer Overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white z-50">
            <Sidebar className="w-full h-full border-r-0" />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onToggleSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-12 flex flex-col justify-between">
          <Outlet />

          {/* Elegant Footer Credits */}
          <footer className="mt-14 pt-6 border-t border-slate-200/60 text-center text-xs text-slate-400 space-y-1.5 select-none">
            <p className="font-extrabold text-slate-600 tracking-wider text-[11px] uppercase">
              AUREN FINANCE <span className="text-primary-accent">•</span> WORK. LIFE. IN BALANCE.
            </p>
            <p className="text-[11px] text-slate-500">
              Crafted with care by{' '}
              <a
                href="https://www.facebook.com/Ilove.tomboybaddie"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-slate-700 hover:text-primary-accent transition-colors underline decoration-slate-300 underline-offset-2"
              >
                Vincent Paul Ecaldre
              </a>
              {' '}&bull;{' '}
              <a
                href="https://www.facebook.com/Ilove.tomboybaddie"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-accent hover:underline font-semibold"
              >
                Facebook
              </a>
              {' '}&bull;{' '}
              <a
                href="mailto:vincentecaldre25@gmail.com"
                className="text-slate-500 hover:underline font-medium"
              >
                vincentecaldre25@gmail.com
              </a>
            </p>
          </footer>
        </main>

        {/* Mobile Bottom Navigation with Floating Record Button */}
        <BottomNav onQuickRecord={() => setIsQuickRecordOpen(true)} />

        {/* Global Quick Record Modal */}
        <QuickRecordModal
          isOpen={isQuickRecordOpen}
          onClose={() => setIsQuickRecordOpen(false)}
          onSuccess={() => {
            // Trigger window event or automatic refresh if needed
            window.dispatchEvent(new Event('transaction_recorded'))
          }}
        />

        {/* Global Logout Confirmation Modal */}
        <LogoutModal />
      </div>
    </div>

    {/* Trial Expired / Suspended Blurry Paywall Modal */}
    {isLocked && (
      <TrialExpiredPaywall
        reason={accountStatus === 'suspended' ? 'suspended' : 'expired'}
      />
    )}
  </div>
  )
}
