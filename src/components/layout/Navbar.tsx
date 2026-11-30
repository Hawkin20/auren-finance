import React from 'react'
import { Link } from 'react-router-dom'
import { Menu, User, LogOut, CheckCircle2, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface NavbarProps {
  onToggleSidebar?: () => void
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const { user, profile, isConfigured, signOut } = useAuth()

  return (
    <header className="h-16 border-b border-slate-200/80 bg-white/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
            AUREN Workspace
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Backend Connectivity Status Pill */}
        <div
          title={
            isConfigured
              ? 'Supabase backend connected'
              : 'Supabase credentials pending in .env'
          }
          className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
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
          <div className="flex items-center gap-2">
            <div className="flex flex-col text-right hidden sm:block">
              <span className="text-xs font-semibold text-slate-800">
                {profile?.full_name || user.email}
              </span>
              <span className="text-[10px] text-slate-400">
                {profile?.username ? `@${profile.username}` : 'Member'}
              </span>
            </div>
            <button
              onClick={() => signOut()}
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/auth"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors shadow-sm shadow-emerald-700/20"
          >
            <User className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  )
}
