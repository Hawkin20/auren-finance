import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Clock,
} from 'lucide-react'

import type { CurrencyCode } from '@/types'

export const OnboardingPage: React.FC = () => {
  const { user, profile, accountStatus, isOnboarded, claimTrial } = useAuth()
  const navigate = useNavigate()

  // Auto-redirect if already active/onboarded
  useEffect(() => {
    if (isOnboarded || accountStatus === 'trial_active' || accountStatus === 'active') {
      navigate('/', { replace: true })
    }
  }, [isOnboarded, accountStatus, navigate])

  const [username, setUsername] = useState(
    profile?.username || user?.email?.split('@')[0] || ''
  )
  const [preferredCurrency, setPreferredCurrency] = useState<CurrencyCode>(
    profile?.preferred_currency || 'PHP'
  )
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleClaimTrial = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const cleanedUsername = username.trim().toLowerCase()
    if (cleanedUsername.length < 4 || cleanedUsername.length > 20) {
      setErrorMessage('Username must be between 4 and 20 characters.')
      return
    }

    if (!/^[a-z0-9_]+$/.test(cleanedUsername)) {
      setErrorMessage(
        'Username can only contain letters, numbers, and underscores (no spaces).'
      )
      return
    }

    setLoading(true)
    try {
      const res = await claimTrial(preferredCurrency, cleanedUsername)
      if (!res.success) {
        throw new Error(res.error || 'Failed to claim trial.')
      }
      navigate('/', { replace: true })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error setting up account.'
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 sm:p-6">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
        {/* Brand & Step indicator */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-bold text-xl mx-auto shadow-md shadow-emerald-700/20">
            A
          </div>
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-widest block">
            Step 1 of 1 • Account Setup
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Welcome to AUREN Finance
          </h1>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Complete your personal preferences and claim your 14-day full-access free trial.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleClaimTrial} className="space-y-6">
          {/* Username selection */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Choose your AUREN Username
            </label>
            <div className="relative">
              <span className="text-sm font-bold text-slate-400 absolute left-3.5 top-2.5">
                @
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className="w-full pl-9 pr-4 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">
              4–20 characters, lowercase letters, numbers, and underscores only.
            </span>
          </div>

          {/* Currency selection */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Primary Currency
            </label>
            <select
              value={preferredCurrency}
              onChange={(e) => setPreferredCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
            >
              <option value="PHP">Philippine Peso (₱ PHP)</option>
              <option value="USD">US Dollar ($ USD)</option>
              <option value="EUR">Euro (€ EUR)</option>
              <option value="SGD">Singapore Dollar (S$ SGD)</option>
              <option value="JPY">Japanese Yen (¥ JPY)</option>
              <option value="GBP">British Pound (£ GBP)</option>
            </select>
            <span className="text-[10px] text-slate-400 mt-1 block">
              All wallets and financial totals will default to this currency.
            </span>
          </div>

          {/* 14-Day Trial Box */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>14-Day Full Access Free Trial Included</span>
            </div>
            <ul className="text-[11px] text-emerald-900/80 space-y-1.5 list-disc list-inside">
              <li>Multi-wallet & cash-flow tracking</li>
              <li>Attendance & working hours calculation</li>
              <li>No payment card required to start</li>
              <li>All records retained securely even after trial</li>
            </ul>
          </div>

          {/* Explicit Claim Trial Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-700/20 disabled:opacity-50"
          >
            {loading ? (
              <span>Activating Trial...</span>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Claim 14-Day Free Trial & Enter</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Enterprise PostgreSQL RLS</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Zero Data Leakage</span>
          </div>
        </div>
      </div>
    </div>
  )
}
