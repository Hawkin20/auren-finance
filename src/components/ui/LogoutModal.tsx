import React, { useState, useEffect } from 'react'
import { LogOut, X, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'

export const LogoutModal: React.FC = () => {
  const { user, profile, isLogoutModalOpen, closeLogoutModal, signOut } = useAuth()
  const { language } = useLanguage()
  const [isSigningOut, setIsSigningOut] = useState(false)

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isLogoutModalOpen) {
        closeLogoutModal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isLogoutModalOpen, closeLogoutModal])

  if (!isLogoutModalOpen) return null

  const avatar =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture

  const handleConfirm = async () => {
    setIsSigningOut(true)
    try {
      await signOut()
    } finally {
      setIsSigningOut(false)
    }
  }

  const isEn = language === 'en'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with smooth blur */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={() => !isSigningOut && closeLogoutModal()}
      />

      {/* Modal Dialog Card */}
      <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1B5E3F] via-[#D4AF7C] to-rose-500" />

        <div className="p-6 sm:p-7 space-y-5">
        {/* Top bar with close button */}
        <div className="flex items-center justify-between">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-center justify-center text-rose-600 shadow-xs">
            <LogOut className="w-6 h-6 stroke-[2.2]" />
          </div>
          <button
            onClick={closeLogoutModal}
            disabled={isSigningOut}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-2">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900">
            {isEn ? 'Log out of your account?' : 'Mag-log out sa iyong account?'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            {isEn
              ? 'Are you sure you want to end your session? All your wallets, transactions, and work shifts are securely synced in the cloud.'
              : 'Sigurado ka bang nais mong mag-sign out? Ligtas at naka-sync naman ang lahat ng iyong wallets, gastos, at oras ng trabaho sa database.'}
          </p>
        </div>

        {/* User Account Card Preview */}
        {user && (
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            {avatar ? (
              <img
                src={avatar}
                alt={profile?.full_name || 'User'}
                className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary-accent text-white font-bold text-sm flex items-center justify-center shrink-0 uppercase">
                {profile?.full_name ? profile.full_name[0] : user.email ? user.email[0] : 'U'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span className="text-xs font-bold text-slate-900 block truncate">
                {profile?.full_name || user.email}
              </span>
              <span className="text-[11px] text-slate-500 block truncate">
                {user.email}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 shrink-0">
              <ShieldCheck className="w-3 h-3" />
              <span>{isEn ? 'Synced' : 'Naka-sync'}</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={closeLogoutModal}
            disabled={isSigningOut}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:-translate-y-0.5 active:scale-[0.98] text-slate-700 text-xs font-bold transition-all disabled:opacity-50"
          >
            {isEn ? 'Stay Logged In' : 'Huwag Muna'}
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSigningOut}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 hover:-translate-y-0.5 active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-rose-600/20 disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>
              {isSigningOut
                ? (isEn ? 'Logging out...' : 'Nag-la-log out...')
                : (isEn ? 'Yes, Log Out' : 'Oo, Mag-log out')}
            </span>
          </button>
        </div>
        </div>
      </div>
    </div>
  )
}
