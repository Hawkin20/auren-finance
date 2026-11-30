import React, { useState, useEffect } from 'react'
import { Clock, Sparkles, AlertTriangle, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

interface TrialCountdownProps {
  expiresAt: string | null | undefined
  onExpire?: () => void
}

export const TrialCountdownBanner: React.FC<TrialCountdownProps> = ({ expiresAt, onExpire }) => {
  const [timeLeft, setTimeLeft] = useState<{
    days: number
    hours: number
    minutes: number
    seconds: number
    totalMs: number
  }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMs: 1,
  })

  useEffect(() => {
    if (!expiresAt) return

    const calculateTime = () => {
      const now = new Date().getTime()
      const expiry = new Date(expiresAt).getTime()
      const diff = Math.max(0, expiry - now)

      if (diff <= 0) {
        if (onExpire) onExpire()
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
      const minutes = Math.floor((diff / (1000 * 60)) % 60)
      const seconds = Math.floor((diff / 1000) % 60)

      setTimeLeft({ days, hours, minutes, seconds, totalMs: diff })
    }

    calculateTime()
    const timer = setInterval(calculateTime, 1000)

    return () => clearInterval(timer)
  }, [expiresAt, onExpire])

  if (!expiresAt || timeLeft.totalMs <= 0) {
    return null
  }

  const isUrgent = timeLeft.days < 3

  return (
    <div
      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs transition-colors ${
        isUrgent
          ? 'bg-amber-50/90 border-amber-200 text-amber-900'
          : 'bg-emerald-50/80 border-emerald-200/90 text-emerald-950'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isUrgent ? 'bg-amber-200 text-amber-800' : 'bg-emerald-200 text-emerald-800'
          }`}
        >
          {isUrgent ? <AlertTriangle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                isUrgent ? 'bg-amber-200/70 text-amber-900' : 'bg-emerald-200/70 text-emerald-900'
              }`}
            >
              14-Day Free Trial
            </span>
            <span className="text-xs font-bold">
              {isUrgent ? 'Trial Expiring Soon!' : 'Full-Access Free Trial Active'}
            </span>
          </div>
          <p className="text-[11px] opacity-80 mt-0.5">
            Server-authoritative live countdown. Your data is protected by PostgreSQL RLS.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 self-end sm:self-auto">
        {/* Live Countdown Display */}
        <div className="flex items-center gap-1.5 font-mono text-xs font-black">
          <div className="bg-white/90 border border-slate-200/80 px-2 py-1 rounded-lg text-slate-800 text-center shadow-2xs">
            <span className="text-sm block">{timeLeft.days}</span>
            <span className="text-[8px] uppercase text-slate-400 font-sans block">Days</span>
          </div>
          <span className="opacity-40 font-bold">:</span>
          <div className="bg-white/90 border border-slate-200/80 px-2 py-1 rounded-lg text-slate-800 text-center shadow-2xs">
            <span className="text-sm block">{timeLeft.hours.toString().padStart(2, '0')}</span>
            <span className="text-[8px] uppercase text-slate-400 font-sans block">Hours</span>
          </div>
          <span className="opacity-40 font-bold">:</span>
          <div className="bg-white/90 border border-slate-200/80 px-2 py-1 rounded-lg text-slate-800 text-center shadow-2xs">
            <span className="text-sm block">{timeLeft.minutes.toString().padStart(2, '0')}</span>
            <span className="text-[8px] uppercase text-slate-400 font-sans block">Mins</span>
          </div>
          <span className="opacity-40 font-bold">:</span>
          <div className="bg-white/90 border border-slate-200/80 px-2 py-1 rounded-lg text-emerald-700 text-center shadow-2xs">
            <span className="text-sm block">{timeLeft.seconds.toString().padStart(2, '0')}</span>
            <span className="text-[8px] uppercase text-slate-400 font-sans block">Secs</span>
          </div>
        </div>

        <Link
          to="/settings"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs"
        >
          <Sparkles className="w-3 h-3 text-amber-300" />
          <span>Plans</span>
          <ArrowRight className="w-3 h-3 opacity-60" />
        </Link>
      </div>
    </div>
  )
}
