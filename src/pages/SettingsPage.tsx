import React from 'react'
import { useAuth } from '@/context/AuthContext'
import { isSupabaseConfigured } from '@/lib/supabase'
import { Database, User } from 'lucide-react'

export const SettingsPage: React.FC = () => {
  const { user, profile } = useAuth()

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Settings & Regional Preferences</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage currency, profile information, and system configuration.
        </p>
      </div>

      <div className="space-y-4">
        {/* Profile Card */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">User Account</h3>
              <p className="text-xs text-slate-500">Your profile and login details</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
            <div>
              <span className="text-slate-400 font-medium">Email</span>
              <div className="font-semibold text-slate-800 mt-0.5">
                {user?.email || 'Not signed in'}
              </div>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Full Name</span>
              <div className="font-semibold text-slate-800 mt-0.5">
                {profile?.full_name || 'Guest User'}
              </div>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Username</span>
              <div className="font-semibold text-slate-800 mt-0.5">
                {profile?.username ? `@${profile.username}` : 'Not set'}
              </div>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Primary Currency</span>
              <div className="font-semibold text-slate-800 mt-0.5">
                {profile?.preferred_currency || 'PHP (₱)'}
              </div>
            </div>
          </div>
        </div>

        {/* Database Status Card */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Database Connection</h3>
              <p className="text-xs text-slate-500">Supabase backend and table status</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Supabase Integration:</span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                  isSupabaseConfigured
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isSupabaseConfigured ? 'CONNECTED' : 'PENDING .ENV'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              When connected, all wallet adjustments, income, and expense records are securely stored with PostgreSQL Row Level Security (RLS) so data is never lost.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
