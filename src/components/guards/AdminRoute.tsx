import React from 'react'
import { Navigate, Outlet, Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { ShieldX, ArrowLeft } from 'lucide-react'

export const AdminRoute: React.FC = () => {
  const { user, loading, isAdmin } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-white font-bold text-lg shadow-md animate-pulse">
            A
          </div>
          <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">
            Verifying Admin Authorization
          </span>
        </div>
      </div>
    )
  }

  // Unauthenticated visitor -> redirect to login
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Ordinary User -> 403 Forbidden Access Denied
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldX className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">403 — Unauthorized Access</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Administrator permissions are required to access this area. Your account does not have administrative privileges.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <Outlet />
}
