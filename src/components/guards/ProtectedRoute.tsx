import React from 'react'
import { Navigate, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { ShieldAlert, Clock, LogOut, Mail } from 'lucide-react'

export const ProtectedRoute: React.FC = () => {
  const { user, loading, accountStatus, isOnboarded, signOut } = useAuth()
  const location = useLocation()

  // Neutral loading screen to prevent auth flicker
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-700 flex items-center justify-center text-white font-bold text-lg shadow-md animate-pulse">
            A
          </div>
          <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">
            AUREN Finance
          </span>
        </div>
      </div>
    )
  }

  // 1. Unauthenticated Visitor -> redirect to /login with preserved destination
  if (!user) {
    const destination = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirectTo=${destination}`} replace />
  }

  // 2. Suspended Account Screen
  if (accountStatus === 'suspended') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-rose-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Account Suspended</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your AUREN Finance account has been suspended by the administrator. All your financial data is preserved securely and has not been deleted.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
            <a
              href="mailto:support@aurenfinance.com"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact Support</span>
            </a>
            <button
              onClick={() => signOut()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 3. Expired Trial / Subscription Screen
  if (accountStatus === 'expired') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-amber-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">14-Day Free Trial Ended</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your 14-day free trial has expired. Don't worry—your wallets, transactions, and work records are completely safe and preserved. Contact support to renew or activate your account.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact Support to Renew</span>
            </a>
            <button
              onClick={() => signOut()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 4. Onboarding Required Guard (Force completion before accessing dashboard)
  if (!isOnboarded && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  return <Outlet />
}
