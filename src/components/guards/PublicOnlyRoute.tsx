import React from 'react'
import { Navigate, useSearchParams, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

export const PublicOnlyRoute: React.FC = () => {
  const { user, loading } = useAuth()
  const [searchParams] = useSearchParams()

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

  // Already logged in -> redirect to intended destination or root
  if (user) {
    const redirectTo = searchParams.get('redirectTo') || '/'
    // Sanitize redirect: avoid arbitrary external URLs
    const safeDestination = redirectTo.startsWith('/') ? redirectTo : '/'
    return <Navigate to={safeDestination} replace />
  }

  return <Outlet />
}
