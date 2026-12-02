import React, { useState, useEffect, useMemo } from 'react'
import {
  PiggyBank,
  Plus,
  Target,
  Calendar as CalendarIcon,
  Trophy,
  Wallet as WalletIcon,
  ChevronLeft,
  ChevronRight,
  Lock,
  Clock,
  Check,
  Pause,
  Play,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import { getCurrencySymbol } from '@/lib/fx'
import type {
  SavingsGoal,
  SavingsContribution,
  Wallet,
  CurrencyCode,
  SavingsMode,
} from '@/types'

const CANCELLATION_REASONS = [
  'Goal or priorities changed',
  'Financial circumstances changed',
  'Completed outside AUREN',
  'Unable to continue',
  'Other',
]

function toDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const SavingsPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth()
  const { t } = useLanguage()
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [contributions, setContributions] = useState<SavingsContribution[]>([])
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [loading, setLoading] = useState(true)

  // Time & Calendar State
  const today = useMemo(() => new Date(), [])
  const todayStr = useMemo(() => toDateStr(today), [today])
  const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr)
  const [chartRange, setChartRange] = useState<'1W' | '1M' | '1Y' | 'ALL'>('1M')

  // Contribution Form State
  const [selectedGoalId, setSelectedGoalId] = useState<string>('')
  const [amountInput, setAmountInput] = useState('500.00')
  const [noteInput, setNoteInput] = useState('')
  const [sourceWalletId, setSourceWalletId] = useState('')
  const [submittingContrib, setSubmittingContrib] = useState(false)

  // Feedback / Error
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Create Goal Modal
  const [isNewGoalOpen, setIsNewGoalOpen] = useState(false)
  const [goalName, setGoalName] = useState('')
  const [goalDesc, setGoalDesc] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalTargetDate, setGoalTargetDate] = useState('')
  const [goalCurrency, setGoalCurrency] = useState<CurrencyCode>('PHP')
  const [goalMode, setGoalMode] = useState<SavingsMode>('tracked')
  const [goalWalletId, setGoalWalletId] = useState('')
  const [savingGoal, setSavingGoal] = useState(false)

  // Abort / Cancel Goal Modal
  const [abortingGoal, setAbortingGoal] = useState<SavingsGoal | null>(null)
  const [abortReason, setAbortReason] = useState(CANCELLATION_REASONS[0])
  const [abortNotes, setAbortNotes] = useState('')
  const [abortingSubmitting, setAbortingSubmitting] = useState(false)

  const fetchData = async () => {
    if (!isConfigured || !user) {
      setLoading(false)
      return
    }
    try {
      const [gRes, cRes, wRes] = await Promise.all([
        supabase.from('savings_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('savings_contributions').select('*').eq('user_id', user.id).order('contribution_date', { ascending: false }),
        supabase.from('wallets').select('*').eq('user_id', user.id),
      ])

      if (gRes.data) {
        const gList = gRes.data as SavingsGoal[]
        setGoals(gList)
        const firstActive = gList.find((g) => (g.status || 'active') === 'active')
        if (firstActive && !selectedGoalId) {
          setSelectedGoalId(firstActive.id)
        }
      }
      if (cRes.data) setContributions(cRes.data as SavingsContribution[])
      if (wRes.data) {
        const wList = wRes.data as Wallet[]
        setWallets(wList)
        if (wList.length > 0 && !sourceWalletId) {
          setSourceWalletId(wList[0].id)
          setGoalWalletId(wList[0].id)
        }
      }
    } catch (err) {
      console.warn('Error fetching savings data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user, isConfigured])

  const activeGoals = useMemo(
    () => goals.filter((g) => (g.status || 'active') === 'active'),
    [goals]
  )

  const selectedGoal = useMemo(
    () => goals.find((g) => g.id === selectedGoalId) || activeGoals[0] || null,
    [goals, activeGoals, selectedGoalId]
  )

  const currencySymbol = getCurrencySymbol(profile?.preferred_currency || 'PHP')

  // Aggregated KPIs (from valid completed contributions & active goals)
  const totalSaved = useMemo(
    () => goals.reduce((sum, g) => sum + Number(g.current_amount || 0), 0),
    [goals]
  )

  const totalTarget = useMemo(
    () => activeGoals.reduce((sum, g) => sum + Number(g.target_amount || 0), 0),
    [activeGoals]
  )

  const activeSavedTotal = useMemo(
    () => activeGoals.reduce((sum, g) => sum + Number(g.current_amount || 0), 0),
    [activeGoals]
  )

  const overallProgressPct = totalTarget > 0 ? Math.min(100, (activeSavedTotal / totalTarget) * 100) : 0
  const remainingTarget = Math.max(totalTarget - activeSavedTotal, 0)

  const thisMonthSaved = useMemo(() => {
    const monthPrefix = todayStr.slice(0, 7)
    return contributions
      .filter((c) => c.status === 'completed' && c.contribution_date.startsWith(monthPrefix))
      .reduce((sum, c) => sum + Number(c.amount || 0), 0)
  }, [contributions, todayStr])

  const nextMilestonePct = useMemo(() => {
    if (overallProgressPct < 25) return 25
    if (overallProgressPct < 50) return 50
    if (overallProgressPct < 75) return 75
    return 100
  }, [overallProgressPct])

  // Dynamic Chart Data based on 1W / 1M / 1Y / ALL
  const chartData = useMemo(() => {
    const completed = contributions.filter((c) => c.status === 'completed')
    const cutoff = new Date()
    if (chartRange === '1W') cutoff.setDate(cutoff.getDate() - 7)
    else if (chartRange === '1M') cutoff.setDate(cutoff.getDate() - 30)
    else if (chartRange === '1Y') cutoff.setFullYear(cutoff.getFullYear() - 1)
    else cutoff.setFullYear(2000)

    const cutoffStr = toDateStr(cutoff)
    const filtered = completed.filter((c) => c.contribution_date >= cutoffStr)

    const grouped: Record<string, number> = {}
    filtered.forEach((c) => {
      const key =
        chartRange === '1Y' || chartRange === 'ALL'
          ? c.contribution_date.slice(0, 7)
          : c.contribution_date
      grouped[key] = (grouped[key] || 0) + Number(c.amount || 0)
    })

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, val]) => ({
        label:
          chartRange === '1Y' || chartRange === 'ALL'
            ? k
            : new Date(k).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        amount: val,
      }))
  }, [contributions, chartRange])

  const upcomingScheduled = useMemo(
    () =>
      contributions
        .filter((c) => c.status === 'scheduled' && c.contribution_date > todayStr)
        .sort((a, b) => a.contribution_date.localeCompare(b.contribution_date)),
    [contributions, todayStr]
  )

  // Calendar Grid
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const startDow = firstDay.getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const cells: { date: Date; dateStr: string; inMonth: boolean }[] = []
    const prevDays = new Date(year, month, 0).getDate()
    for (let i = startDow - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevDays - i)
      cells.push({ date: d, dateStr: toDateStr(d), inMonth: false })
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(year, month, dNum)
      cells.push({ date: d, dateStr: toDateStr(d), inMonth: true })
    }
    const total = cells.length <= 35 ? 35 : 42
    let nextDay = 1
    while (cells.length < total) {
      const d = new Date(year, month + 1, nextDay++)
      cells.push({ date: d, dateStr: toDateStr(d), inMonth: false })
    }
    return cells
  }, [currentMonth])

  const dateType = selectedDateStr < todayStr ? 'past' : selectedDateStr === todayStr ? 'today' : 'future'

  // Submit Today's Actual Contribution OR Future Scheduled Plan via Trusted RPC
  const handleRecordContribution = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedGoal) return
    setErrorMsg(null)
    setFeedbackMsg(null)

    if (dateType === 'past') {
      setErrorMsg('Past dates are locked and cannot receive new contributions.')
      return
    }

    const amt = parseFloat(amountInput)
    if (!amt || amt <= 0) {
      setErrorMsg('Please enter a valid positive amount.')
      return
    }

    setSubmittingContrib(true)
    try {
      const { error } = await supabase.rpc('record_savings_contribution', {
        p_goal_id: selectedGoal.id,
        p_amount: amt,
        p_contribution_date: selectedDateStr,
        p_note: noteInput.trim() || null,
        p_source_wallet_id:
          selectedGoal.savings_mode === 'wallet_linked' && dateType === 'today'
            ? sourceWalletId || selectedGoal.linked_wallet_id || null
            : null,
        p_client_today: todayStr,
      })

      if (error) throw error

      setFeedbackMsg(
        dateType === 'today'
          ? `Recorded ${currencySymbol}${amt.toLocaleString()} toward "${selectedGoal.name}"!`
          : `Scheduled ${currencySymbol}${amt.toLocaleString()} for ${selectedDateStr}!`
      )
      setNoteInput('')
      setTimeout(() => setFeedbackMsg(null), 4000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to record contribution.')
    } finally {
      setSubmittingContrib(false)
    }
  }

  // Cancel a future scheduled contribution
  const handleCancelScheduled = async (contribId: string) => {
    if (!confirm('Cancel this scheduled contribution?')) return
    try {
      const { error } = await supabase
        .from('savings_contributions')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', contribId)
      if (error) throw error
      setFeedbackMsg('Scheduled contribution cancelled.')
      setTimeout(() => setFeedbackMsg(null), 3000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to cancel scheduled plan.')
    }
  }

  // Create New Savings Goal
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSavingGoal(true)
    setErrorMsg(null)
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .insert({
          user_id: user.id,
          name: goalName.trim(),
          description: goalDesc.trim() || null,
          target_amount: parseFloat(goalTarget) || 0,
          current_amount: 0,
          currency: goalCurrency,
          start_date: todayStr,
          target_date: goalTargetDate || null,
          status: 'active',
          savings_mode: goalMode,
          linked_wallet_id: goalMode === 'wallet_linked' ? goalWalletId || null : null,
        })
        .select()
        .single()

      if (error) throw error
      if (data) setSelectedGoalId(data.id)
      setIsNewGoalOpen(false)
      setGoalName('')
      setGoalDesc('')
      setGoalTarget('')
      setGoalTargetDate('')
      setFeedbackMsg('New savings goal created!')
      setTimeout(() => setFeedbackMsg(null), 3000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create savings goal.')
    } finally {
      setSavingGoal(false)
    }
  }

  // Goal Lifecycle Transitions (Pause, Resume, Complete)
  const handleGoalTransition = async (goalId: string, newStatus: 'active' | 'paused' | 'completed') => {
    const label = newStatus === 'paused' ? 'pause' : newStatus === 'active' ? 'resume' : 'mark as completed'
    if (!confirm(`Are you sure you want to ${label} this goal?`)) return
    setErrorMsg(null)
    try {
      const { error } = await supabase.rpc('update_savings_goal_status', {
        p_goal_id: goalId,
        p_new_status: newStatus,
      })
      if (error) throw error
      setFeedbackMsg(`Goal updated to ${newStatus}.`)
      setTimeout(() => setFeedbackMsg(null), 3000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update goal status.')
    }
  }

  // Abort / Cancel Goal with mandatory reason
  const handleConfirmAbort = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!abortingGoal) return
    setAbortingSubmitting(true)
    setErrorMsg(null)
    try {
      const { error } = await supabase.rpc('update_savings_goal_status', {
        p_goal_id: abortingGoal.id,
        p_new_status: 'aborted',
        p_reason: abortReason,
        p_notes: abortNotes.trim() || null,
      })
      if (error) throw error
      setAbortingGoal(null)
      setAbortNotes('')
      setFeedbackMsg('Goal cancelled and future scheduled contributions cleared.')
      setTimeout(() => setFeedbackMsg(null), 4000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to cancel goal.')
    } finally {
      setAbortingSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1B5E3F]/10 border border-[#1B5E3F]/20 flex items-center justify-center text-[#1B5E3F]">
            <PiggyBank className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {t.savingsTitle}
            </h1>
            <p className="text-xs text-slate-500">
              {t.savingsSub}
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setGoalCurrency((profile?.preferred_currency as CurrencyCode) || 'PHP')
            setIsNewGoalOpen(true)
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B5E3F] hover:bg-[#12422C] text-white text-xs font-bold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal</span>
        </button>
      </div>

      {/* FEEDBACK / ERROR BANNERS */}
      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 4 KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#1B5E3F] flex items-center justify-center shrink-0">
            <WalletIcon className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Total Saved</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-900">
              {currencySymbol}{totalSaved.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#1B5E3F] flex items-center justify-center shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Active Goals</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-900">
              {activeGoals.length}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#1B5E3F] flex items-center justify-center shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">This Month</span>
            <span className="text-lg sm:text-xl font-extrabold text-[#1B5E3F]">
              +{currencySymbol}{thisMonthSaved.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Next Milestone</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-900">
              {nextMilestonePct}%
            </span>
          </div>
        </div>
      </div>

      {/* MAIN GRID: SAVINGS OVERVIEW + CONTRIBUTION CALENDAR (LEFT 8) & TODAY'S CONTRIBUTION + UPCOMING (RIGHT 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (8 COLS) */}
        <div className="lg:col-span-8 space-y-6">
          {/* SAVINGS OVERVIEW + CONTRIBUTION ACTIVITY CHART */}
          <div className="bg-theme-card rounded-3xl border border-theme p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-extrabold text-slate-900">Savings Overview</h2>
              <div className="flex items-center p-1 bg-slate-100 rounded-xl text-[11px] font-bold">
                {(['1W', '1M', '1Y', 'ALL'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setChartRange(r)}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      chartRange === r ? 'bg-[#1B5E3F] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r === 'ALL' ? 'All' : r}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Left Progress Summary */}
              <div className="md:col-span-5 space-y-3">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-slate-400 font-semibold block">Current Total</span>
                    <span className="text-2xl sm:text-3xl font-black text-slate-900">
                      {currencySymbol}{activeSavedTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 font-semibold block">Goal Target</span>
                    <span className="text-base font-extrabold text-slate-700">
                      {currencySymbol}{totalTarget.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1B5E3F] rounded-full transition-all duration-300"
                    style={{ width: `${overallProgressPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-slate-700">{overallProgressPct.toFixed(1)}% completed</span>
                  <span className="text-slate-400">{currencySymbol}{remainingTarget.toLocaleString()} remaining</span>
                </div>
              </div>

              {/* Right Contribution Activity Bar Chart */}
              <div className="md:col-span-7">
                <span className="text-xs font-bold text-slate-700 block mb-2">Contribution Activity</span>
                {chartData.length === 0 ? (
                  <div className="h-36 rounded-2xl bg-slate-50/70 border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                    No contributions recorded in this period yet.
                  </div>
                ) : (
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <XAxis dataKey="label" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} width={40} />
                        <Tooltip
                          formatter={(val: any) => [`${currencySymbol}${Number(val || 0).toLocaleString()}`, 'Saved']}
                        />
                        <Bar dataKey="amount" fill="#1B5E3F" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CONTRIBUTION CALENDAR */}
          <div className="bg-theme-card rounded-3xl border border-theme p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#1B5E3F]" />
                <h2 className="text-sm font-extrabold text-slate-900">Contribution Calendar</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-extrabold text-slate-900 min-w-[110px] text-center">
                  {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1))
                    setSelectedDateStr(todayStr)
                  }}
                  className="ml-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-[#1B5E3F] border border-emerald-200 text-[11px] font-bold"
                >
                  Today: {today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </button>
              </div>
            </div>

            <div>
              <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 pb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((cell) => {
                  const isPast = cell.dateStr < todayStr
                  const isToday = cell.dateStr === todayStr
                  const isSelected = cell.dateStr === selectedDateStr
                  const hasCompleted = contributions.some(
                    (c) => c.contribution_date === cell.dateStr && c.status === 'completed'
                  )
                  const hasScheduled = contributions.some(
                    (c) => c.contribution_date === cell.dateStr && c.status === 'scheduled'
                  )

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDateStr(cell.dateStr)}
                      className={`h-12 sm:h-14 rounded-xl flex flex-col items-center justify-center relative border transition-all ${
                        isSelected
                          ? 'bg-emerald-50 border-[#1B5E3F] text-[#1B5E3F] ring-2 ring-[#1B5E3F]/20 font-extrabold'
                          : isToday
                          ? 'bg-emerald-50/50 border-emerald-300 text-[#1B5E3F] font-bold'
                          : isPast
                          ? 'bg-slate-50/60 border-slate-100 text-slate-400'
                          : cell.inMonth
                          ? 'bg-white hover:bg-slate-50 border-slate-100 text-slate-800'
                          : 'bg-slate-50/30 border-transparent text-slate-300'
                      }`}
                    >
                      <span className="text-xs font-bold">{cell.date.getDate()}</span>
                      <span className="mt-0.5 flex items-center justify-center h-3">
                        {hasCompleted ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                        ) : hasScheduled ? (
                          <Clock className="w-2.5 h-2.5 text-blue-500" />
                        ) : isPast ? (
                          <Lock className="w-2.5 h-2.5 text-slate-300" />
                        ) : null}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-600" /> Contributed</span>
              <span className="inline-flex items-center gap-1.5"><Lock className="w-3 h-3 text-slate-400" /> Locked (Past)</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="w-3 h-3 text-blue-500" /> Scheduled (Future)</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 COLS): TODAY'S CONTRIBUTION + UPCOMING SCHEDULED */}
        <div className="lg:col-span-4 space-y-6">
          {/* TODAY'S / SCHEDULED CONTRIBUTION PANEL */}
          <form
            onSubmit={handleRecordContribution}
            className="bg-theme-card rounded-3xl border border-theme p-5 sm:p-6 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#1B5E3F]" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  {dateType === 'today'
                    ? "Today's Contribution"
                    : dateType === 'future'
                    ? `Schedule (${selectedDateStr})`
                    : `Locked (${selectedDateStr})`}
                </h3>
              </div>
            </div>

            {activeGoals.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 space-y-2">
                <p>Create an active savings goal first to start contributing.</p>
                <button
                  type="button"
                  onClick={() => setIsNewGoalOpen(true)}
                  className="text-[#1B5E3F] font-bold hover:underline"
                >
                  + Create Goal
                </button>
              </div>
            ) : dateType === 'past' ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-700">
                  <Lock className="w-4 h-4 text-slate-500" />
                  <span>Past Date Locked</span>
                </div>
                <p>
                  Past dates cannot receive ordinary new contributions. Select <strong>Today</strong> to record actual savings or a <strong>Future date</strong> to schedule a plan.
                </p>
                <div className="pt-2 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-700 block">Recorded on {selectedDateStr}:</span>
                  {contributions.filter((c) => c.contribution_date === selectedDateStr).length === 0 ? (
                    <span className="text-[11px] text-slate-400 italic">No contributions on this date.</span>
                  ) : (
                    contributions
                      .filter((c) => c.contribution_date === selectedDateStr)
                      .map((c) => (
                        <div key={c.id} className="p-2 rounded-lg bg-white border border-slate-200 flex justify-between">
                          <span className="font-semibold text-slate-700">{c.note || c.status}</span>
                          <span className="font-bold text-[#1B5E3F]">+{currencySymbol}{Number(c.amount).toLocaleString()}</span>
                        </div>
                      ))
                  )}
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Selected Goal</label>
                  <select
                    value={selectedGoal?.id || ''}
                    onChange={(e) => setSelectedGoalId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                  >
                    {activeGoals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({getCurrencySymbol(g.currency)}{Number(g.current_amount).toLocaleString()} / {Number(g.target_amount).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedGoal?.savings_mode === 'wallet_linked' && dateType === 'today' && wallets.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Source Wallet (Transfer)</label>
                    <select
                      value={sourceWalletId}
                      onChange={(e) => setSourceWalletId(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({getCurrencySymbol(w.currency)}{Number(w.balance).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Amount</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">
                      {getCurrencySymbol(selectedGoal?.currency || 'PHP')}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      required
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Note (Optional)</label>
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add a note..."
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingContrib}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1B5E3F] hover:bg-[#12422C] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {submittingContrib
                      ? 'Saving...'
                      : dateType === 'today'
                      ? 'Record contribution'
                      : 'Schedule contribution'}
                  </span>
                </button>

                <div
                  className={`p-3 rounded-xl text-[11px] flex items-start gap-2 border ${
                    dateType === 'today'
                      ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-800'
                      : 'bg-blue-50/70 border-blue-200/80 text-blue-800'
                  }`}
                >
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {dateType === 'today'
                      ? 'Today is the only available date for an actual contribution.'
                      : 'Future dates create scheduled plans and do not increase your actual savings balance until completed.'}
                  </span>
                </div>
              </>
            )}
          </form>

          {/* UPCOMING SCHEDULED CONTRIBUTIONS */}
          <div className="bg-theme-card rounded-3xl border border-theme p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-900">Upcoming Scheduled Contributions</h3>
              <span className="text-[11px] font-bold text-slate-400">{upcomingScheduled.length}</span>
            </div>

            {upcomingScheduled.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-3 text-center">
                No scheduled contributions yet. Click a future date on the calendar to plan one.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {upcomingScheduled.map((c) => {
                  const g = goals.find((goal) => goal.id === c.goal_id)
                  return (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-800 block truncate">
                          {c.contribution_date}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate">
                          {g?.name || 'Goal'} • Scheduled
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-extrabold text-[#1B5E3F]">
                          +{getCurrencySymbol(c.currency)}{Number(c.amount).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCancelScheduled(c.id)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Cancel scheduled plan"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: MY SAVINGS GOALS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#1B5E3F]" />
            <h2 className="text-sm font-extrabold text-slate-900">My Savings Goals</h2>
          </div>
          <span className="text-xs text-slate-400">{goals.length} total</span>
        </div>

        {!loading && goals.length === 0 ? (
          <div className="p-8 rounded-3xl bg-theme-card border border-dashed border-slate-200 text-center space-y-3">
            <p className="text-xs text-slate-500">You have no savings goals yet. Create your first goal to start tracking!</p>
            <button
              onClick={() => setIsNewGoalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B5E3F] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Goal</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map((g) => {
              const status = g.status || (g.is_completed ? 'completed' : 'active')
              const pct = g.target_amount > 0 ? Math.min(100, (Number(g.current_amount) / Number(g.target_amount)) * 100) : 0
              const gSym = getCurrencySymbol(g.currency)

              return (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">{g.name}</h3>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {gSym}{Number(g.current_amount).toLocaleString()} / {gSym}{Number(g.target_amount).toLocaleString()}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          status === 'active'
                            ? 'bg-emerald-50 text-[#1B5E3F] border border-emerald-200'
                            : status === 'paused'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : status === 'completed'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            status === 'aborted' ? 'bg-slate-400' : 'bg-[#1B5E3F]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">{pct.toFixed(1)}%</span>
                    </div>

                    {status === 'aborted' && g.cancellation_reason && (
                      <p className="text-[10px] text-rose-600 bg-rose-50 px-2 py-1 rounded-lg">
                        Cancelled: {g.cancellation_reason}
                      </p>
                    )}
                  </div>

                  {/* Lifecycle Controls */}
                  {status !== 'aborted' && status !== 'completed' && (
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-1.5 text-[10px] font-bold">
                      {status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => handleGoalTransition(g.id, 'paused')}
                          className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 flex items-center gap-1"
                        >
                          <Pause className="w-3 h-3" />
                          <span>Pause</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleGoalTransition(g.id, 'active')}
                          className="px-2 py-1 rounded-lg bg-emerald-50 text-[#1B5E3F] hover:bg-emerald-100 flex items-center gap-1"
                        >
                          <Play className="w-3 h-3" />
                          <span>Resume</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleGoalTransition(g.id, 'completed')}
                        className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        <span>Complete</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAbortingGoal(g)
                          setAbortReason(CANCELLATION_REASONS[0])
                          setAbortNotes('')
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* MODAL: NEW GOAL */}
      {isNewGoalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Create Savings Goal</h3>
              <button onClick={() => setIsNewGoalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-3.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Goal Title</label>
                <input
                  type="text"
                  required
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="e.g. Emergency Fund, Dream Vacation, New Laptop"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder="20000"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Date (Optional)</label>
                  <input
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Savings Mode</label>
                <select
                  value={goalMode}
                  onChange={(e) => setGoalMode(e.target.value as SavingsMode)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="tracked">Tracked Only (does not modify wallet balances)</option>
                  <option value="wallet_linked">Wallet-Linked (deducts from source wallet on deposit)</option>
                </select>
              </div>

              {goalMode === 'wallet_linked' && wallets.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Default Source Wallet</label>
                  <select
                    value={goalWalletId}
                    onChange={(e) => setGoalWalletId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description (Optional)</label>
                <input
                  type="text"
                  value={goalDesc}
                  onChange={(e) => setGoalDesc(e.target.value)}
                  placeholder="Why this goal matters..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewGoalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGoal}
                  className="px-4 py-2 rounded-xl bg-[#1B5E3F] text-white font-bold"
                >
                  {savingGoal ? 'Creating...' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ABORT / CANCEL GOAL WITH MANDATORY REASON */}
      {abortingGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmAbort}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Cancel Goal: {abortingGoal.name}</h3>
              <button type="button" onClick={() => setAbortingGoal(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-slate-500">
              Your completed savings history will be preserved, and any future scheduled plans will be cancelled.
            </p>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Cancellation Reason</label>
              <select
                value={abortReason}
                onChange={(e) => setAbortReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                {CANCELLATION_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Additional Notes {abortReason === 'Other' ? '(Required)' : '(Optional)'}</label>
              <textarea
                rows={2}
                required={abortReason === 'Other'}
                value={abortNotes}
                onChange={(e) => setAbortNotes(e.target.value)}
                placeholder="Explain briefly..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAbortingGoal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Keep Goal
              </button>
              <button
                type="submit"
                disabled={abortingSubmitting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {abortingSubmitting ? 'Cancelling...' : 'Confirm Cancel Goal'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
