import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'
import { BottomNav } from './BottomNav'
import { QuickRecordModal } from '../ui/QuickRecordModal'
import { LogoutModal } from '../ui/LogoutModal'

export const AppLayout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [isQuickRecordOpen, setIsQuickRecordOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-theme-page text-theme-body">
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-8">
          <Outlet />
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
  )
}
