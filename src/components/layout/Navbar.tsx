import React from 'react'
import { Link } from 'react-router-dom'
import { Menu, User, LogOut, CheckCircle2, AlertTriangle, Globe } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { AurenLogo } from '@/components/brand/AurenLogo'

interface NavbarProps {
  onToggleSidebar?: () => void
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const { user, profile, isConfigured, openLogoutModal } = useAuth()
  const { language, setLanguage } = useLanguage()

  const avatar =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture

  return (
    <header className="h-16 border-b border-theme bg-theme-card/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2.5">
          <Link to="/" className="lg:hidden flex items-center">
            <AurenLogo variant="horizontal" size="sm" />
          </Link>
          <span className="hidden lg:inline-flex text-[11px] font-bold uppercase tracking-wider text-primary-accent bg-primary-accent-light px-2.5 py-1 rounded-lg border border-primary-accent/20">
            AUREN Workspace
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Quick Language Switcher Button (1-Tap Toggle) */}
        <button
          onClick={() => setLanguage(language === 'en' ? 'fil' : 'en')}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
          title="Toggle between English and Filipino"
        >
          <Globe className="w-3.5 h-3.5 text-primary-accent" />
          <span className="uppercase">{language === 'en' ? 'EN' : 'FIL'}</span>
        </button>

        {/* Backend Connectivity Status Pill */}
        <div
          title={
            isConfigured
              ? 'Supabase database connected securely'
              : 'Supabase credentials pending in .env'
          }
          className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            isConfigured
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {isConfigured ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Supabase Ready</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Setup Supabase</span>
            </>
          )}
        </div>

        {/* User Account / Auth state */}
        {user ? (
          <div className="flex items-center gap-2.5">
            <Link to="/settings" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              {avatar ? (
                <img
                  src={avatar}
                  alt={profile?.full_name || 'Profile'}
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 shadow-xs"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary-accent text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                  {profile?.full_name ? profile.full_name[0] : user.email ? user.email[0] : 'U'}
                </div>
              )}
              <div className="flex flex-col text-left hidden sm:block">
                <span className="text-xs font-bold text-slate-800 leading-tight block">
                  {profile?.full_name || user.email}
                </span>
                <span className="text-[10px] text-slate-400 leading-tight block">
                  {profile?.username ? `@${profile.username}` : 'Member'}
                </span>
              </div>
            </Link>

            <button
              onClick={openLogoutModal}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/auth"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-accent text-white text-xs font-semibold hover:opacity-90 transition-opacity shadow-xs"
          >
            <User className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  )
}
