import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import {
  ShieldCheck,
  Sparkles,
  Lock,
  Mail,
  User,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react'
import { AurenLogo } from '@/components/brand/AurenLogo'

export const AuthPage: React.FC = () => {
  const navigate = useNavigate()
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isFbUnavailableOpen, setIsFbUnavailableOpen] = useState(false)

  // Surface OAuth errors returned in URL query or hash by Supabase
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const errDesc =
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error')

    if (errDesc) {
      setErrorMessage(decodeURIComponent(errDesc.replace(/\+/g, ' ')))
    }
  }, [])

  // 1-Click Social Sign-In (Google & Facebook)
  const handleOAuth = async (provider: 'google' | 'facebook') => {
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Kailangan munang ikabit ang Supabase credentials sa .env bago mag-login gamit ang Google o Facebook.'
      )
      return
    }

    try {
      setLoading(true)
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      })
      if (error) throw error
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : `Failed to connect with ${provider}. Make sure ${provider} provider is enabled in Supabase Dashboard.`
      setErrorMessage(message)
    } finally {
      setLoading(false)
    }
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Supabase backend is not yet connected. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
      )
      return
    }

    setLoading(true)
    try {
      if (isSignUp) {
        // Sign Up with Supabase Auth
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              username: username.toLowerCase().trim(),
            },
          },
        })

        if (error) throw error

        if (data.user) {
          setSuccessMessage(
            'Account created successfully! Check your email for confirmation or sign in now.'
          )
        }
      } else {
        // Sign In
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error
        navigate('/')
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Authentication failed'
      setErrorMessage(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* 75% Left-Side Branding & Botanical Geometric Visual */}
      <div className="md:w-7/12 lg:w-3/4 bg-radial from-emerald-900 via-emerald-950 to-slate-950 p-8 sm:p-12 lg:p-16 flex flex-col justify-between text-white relative overflow-hidden">
        {/* Subtle decorative background circles / organic botanical waves */}
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-600/20 blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none animate-pulse" />
        <div className="absolute top-1/2 left-1/3 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <AurenLogo variant="horizontal" size="md" isDark />
          </Link>
        </div>

        <div className="relative z-10 my-12 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/60 border border-emerald-600/40 text-emerald-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>WORK. LIFE. IN BALANCE.</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
            Financial clarity designed for everyday life and work.
          </h1>

          <p className="mt-4 text-emerald-100/80 text-sm sm:text-base leading-relaxed">
            Manage wallets, track income and expenses, monitor work shifts, and organize life milestones in one clean, privacy-first platform.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-8 pt-8 border-t border-emerald-800/40 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <span>Multi-Wallet & Bank Reconciliation</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <span>Shift Attendance & Salary Forecasting</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-emerald-300/60">
          © {new Date().getFullYear()} AUREN Finance. Built with care for everyday balance.
        </div>
      </div>

      {/* 25% Right-Side Clean Authentication Form */}
      <div className="md:w-5/12 lg:w-1/4 p-6 sm:p-10 flex flex-col justify-center bg-white border-l border-slate-200/80">
        <div className="w-full max-w-sm mx-auto space-y-6">
          <div className="md:hidden flex justify-center pb-2">
            <AurenLogo variant="full" size="md" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isSignUp
                ? 'Join AUREN to start organizing your finances'
                : 'Sign in to access your personal dashboard'}
            </p>
          </div>

          {/* Social OAuth One-Click Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => handleOAuth('google')}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 hover:-translate-y-0.5 active:scale-[0.98] text-slate-700 text-xs font-bold flex items-center justify-center gap-3 transition-all duration-200 shadow-2xs hover:shadow-sm disabled:opacity-50 group"
            >
              <svg className="w-4 h-4 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFbUnavailableOpen(true)}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-100/80 hover:-translate-y-0.5 active:scale-[0.98] text-slate-600 text-xs font-semibold flex items-center justify-center gap-2.5 transition-all duration-200 shadow-2xs disabled:opacity-50 relative group"
            >
              <svg className="w-4 h-4 fill-[#1877F2] opacity-80" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>Continue with Facebook</span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[9px] font-bold uppercase tracking-wider">
                <Lock className="w-2.5 h-2.5" />
                Locked
              </span>
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-[11px] uppercase tracking-wider text-slate-400 font-semibold absolute">
              or with email
            </span>
          </div>

          {/* Connection warning if Supabase not ready */}
          {!isSupabaseConfigured && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Supabase Connection Needed</span>
              </div>
              <p className="text-[11px] text-amber-700 leading-normal">
                I-setup lang ang Supabase credentials sa <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">.env</code> para makapag-login at auto-signup.
              </p>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {isSignUp && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Maria Santos"
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Username
                  </label>
                  <div className="relative">
                    <span className="text-xs font-bold text-slate-400 absolute left-3 top-2.5">
                      @
                    </span>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="mariasantos"
                      className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    4-20 characters, letters, numbers, and underscores.
                  </span>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1B5E3F] hover:bg-[#12422C] hover:-translate-y-0.5 active:scale-[0.98] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all duration-200 shadow-md shadow-[#1B5E3F]/25 disabled:opacity-50 group"
            >
              {loading ? (
                <span>Loading...</span>
              ) : (
                <>
                  <span>{isSignUp ? 'Create Account' : 'Sign In with Email'}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp)
                setErrorMessage(null)
                setSuccessMessage(null)
              }}
              className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold"
            >
              {isSignUp
                ? 'Already have an account? Sign in'
                : "Don't have an account? Create one"}
            </button>
          </div>

          <div className="text-center space-y-1">
            <Link to="/" className="text-xs text-slate-400 hover:text-slate-600 block">
              ← Return to Dashboard
            </Link>
            <p className="text-[10px] text-slate-400 pt-3 border-t border-slate-100">
              Developed by{' '}
              <a
                href="https://www.facebook.com/Ilove.tomboybaddie"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-700 hover:text-emerald-700 underline"
              >
                Vincent Paul Ecaldre
              </a>
              <br />
              <span className="flex items-center justify-center gap-2 mt-0.5">
                <a
                  href="https://www.facebook.com/Ilove.tomboybaddie"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline font-medium"
                >
                  Facebook Profile
                </a>
                <span>•</span>
                <a href="mailto:vincentecaldre25@gmail.com" className="text-slate-500 hover:underline">
                  vincentecaldre25@gmail.com
                </a>
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* FACEBOOK LOGIN UNAVAILABLE / LOCKED MODAL */}
      {isFbUnavailableOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setIsFbUnavailableOpen(false)}
          />
          <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 z-10 space-y-5 text-center">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <Lock className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setIsFbUnavailableOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
                <span>Temporarily Unavailable</span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Facebook Login is Locked
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Sign in with Facebook is currently under maintenance while Meta app verification is being finalized. Please use <strong>Continue with Google</strong> or <strong>Email &amp; Password</strong> to access your account right away.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsFbUnavailableOpen(false)
                  handleOAuth('google')
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1B5E3F] hover:bg-[#12422C] hover:-translate-y-0.5 active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
              >
                <span>Continue with Google Instead</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsFbUnavailableOpen(false)}
                className="w-full py-2 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors"
              >
                Use Email &amp; Password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
