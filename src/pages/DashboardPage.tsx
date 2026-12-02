import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Wallet as WalletIcon,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  PiggyBank,
  CheckCircle2,
  PieChart as PieChartIcon,
  BarChart3,
  Clock,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import { TrialCountdownBanner } from '@/components/ui/TrialCountdownBanner'
import { QuickRecordModal } from '@/components/ui/QuickRecordModal'
import { CurrencyExchangeWidget } from '@/components/ui/CurrencyExchangeWidget'
import type { Wallet, Transaction, SavingsGoal, AttendanceRecord, Budget, TransactionType } from '@/types'

const CHART_COLORS = ['#1B5E3F', '#D4AF7C', '#0284c7', '#7c3aed', '#e11d48', '#10b981', '#64748b']

export const DashboardPage: React.FC = () => {
  const { user, profile, isConfigured, accountStatus, refreshProfile } = useAuth()
  const { t, language } = useLanguage()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [dateFilter, setDateFilter] = useState<'month' | 'all'>('month')

  // Quick Record Modal State
  const [isQuickRecordOpen, setIsQuickRecordOpen] = useState(false)
  const [quickRecordType, setQuickRecordType] = useState<TransactionType>('expense')

  const fetchData = async () => {
    if (!isConfigured || !user) return
    try {
      // 1. Fetch Wallets
      const { data: walletData } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)

      if (walletData) setWallets(walletData as Wallet[])

      // 2. Fetch Transactions
      let query = supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })

      if (dateFilter === 'month') {
        const firstDay = new Date()
        firstDay.setDate(1)
        query = query.gte('date', firstDay.toISOString().split('T')[0])
      }

      const { data: transData } = await query
      if (transData) setTransactions(transData as Transaction[])

      // 3. Fetch Savings Goals
      const { data: sData } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)

      if (sData) setSavingsGoals(sData as SavingsGoal[])

      // 4. Fetch Attendance
      const { data: aData } = await supabase
        .from('attendance_records')
        .select('*')
        .eq('user_id', user.id)

      if (aData) setAttendance(aData as AttendanceRecord[])

      // 5. Fetch Budgets (Spending Limits)
      const { data: bData } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)

      if (bData) setBudgets(bData as Budget[])
    } catch (err) {
      console.warn('Error fetching dashboard data:', err)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user, isConfigured, dateFilter])

  // Listen to cross-module transaction events
  useEffect(() => {
    const handleTxEvent = () => fetchData()
    window.addEventListener('transaction_recorded', handleTxEvent)
    return () => window.removeEventListener('transaction_recorded', handleTxEvent)
  }, [])

  // Real calculations
  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0)
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const totalSavings = savingsGoals.reduce((sum, s) => sum + Number(s.current_amount || 0), 0)
  const totalWorkHours = attendance.reduce((sum, a) => sum + Number(a.total_hours || 0), 0)
  const totalEstimatedSalary = attendance.reduce(
    (sum, a) => sum + Number(a.estimated_earnings || 0),
    0
  )

  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  // Formatted current date
  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  // Dynamic greeting based on hour of day
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? t.greetingMorning : hour < 18 ? t.greetingAfternoon : t.greetingEvening

  // Chart Data: Cash Flow Comparison
  const comparisonData = [
    { name: language === 'en' ? 'Money In' : 'Pumasok (In)', amount: totalIncome },
    { name: language === 'en' ? 'Money Out' : 'Gastos (Out)', amount: totalExpenses },
  ]

  // Chart Data: Expense Categories Breakdown
  const categoryMap: { [key: string]: number } = {}
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      categoryMap[t.category] = (categoryMap[t.category] || 0) + Number(t.amount)
    })

  const categoryChartData = Object.entries(categoryMap).map(([cat, val]) => ({
    name: cat,
    value: val,
  }))

  const openQuickRecord = (type: TransactionType) => {
    setQuickRecordType(type)
    setIsQuickRecordOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* 1. Server-Authoritative Live Trial Banner (Compact) */}
      {accountStatus === 'trial_active' && (
        <TrialCountdownBanner
          expiresAt={profile?.trial_expires_at || profile?.trial_ends_at}
          onExpire={() => refreshProfile()}
        />
      )}

      {/* SECTION 1: HEADER & USER-FRIENDLY QUICK ACTIONS */}
      <div className="bg-theme-card p-6 sm:p-7 rounded-3xl border border-theme shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold text-primary-accent tracking-wider uppercase bg-primary-accent-light px-2.5 py-0.5 rounded-full">
                Personal Overview
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-[11px] text-slate-500 font-semibold">{todayFormatted}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5 tracking-tight">
              {greeting}, {profile?.full_name ? profile.full_name.split(' ')[0] : 'friend'}! 👋
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.dashboardTagline}
            </p>
          </div>

          {/* Timeframe Toggle */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs font-semibold self-start md:self-auto">
            <button
              onClick={() => setDateFilter('month')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                dateFilter === 'month' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              {t.thisMonth}
            </button>
            <button
              onClick={() => setDateFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                dateFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              {t.allTime}
            </button>
          </div>
        </div>

        {/* Big User-Friendly Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* 1. Quick Add Income */}
          <button
            onClick={() => openQuickRecord('income')}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 text-emerald-900 transition-all text-left shadow-2xs group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-700/20 group-hover:scale-105 transition-transform">
              <ArrowDownLeft className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-bold block">{t.recordIncomeBtn}</span>
              <span className="text-[10px] text-emerald-700 font-medium">{t.recordIncomeSub}</span>
            </div>
          </button>

          {/* 2. Quick Add Expense */}
          <button
            onClick={() => openQuickRecord('expense')}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100/80 border border-rose-200/80 text-rose-900 transition-all text-left shadow-2xs group"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-rose-600/20 group-hover:scale-105 transition-transform">
              <ArrowUpRight className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-bold block">{t.recordExpenseBtn}</span>
              <span className="text-[10px] text-rose-700 font-medium">{t.recordExpenseSub}</span>
            </div>
          </button>

          {/* 3. Quick Work Clock */}
          <Link
            to="/work"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 transition-all text-left shadow-2xs group"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-bold block">{t.workTimerBtn}</span>
              <span className="text-[10px] text-slate-500 font-medium">{t.workTimerSub}</span>
            </div>
          </Link>
        </div>
      </div>

      {/* SECTION 2: 4 MULTI-METRIC SIMPLIFIED KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. My Balance */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-bold text-slate-700">{t.myBalance}</span>
            <div className="p-2 rounded-xl bg-primary-accent-light text-primary-accent">
              <WalletIcon className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {currencySymbol}
              {totalBalance.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {t.acrossWallets.replace('{count}', wallets.length.toString())}
            </div>
          </div>
        </div>

        {/* 2. Money In */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-bold text-slate-700">{t.moneyIn}</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight">
              +{currencySymbol}
              {totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {t.moneyInDesc}
            </div>
          </div>
        </div>

        {/* 3. Money Out */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-bold text-slate-700">{t.moneyOut}</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-rose-600 tracking-tight">
              -{currencySymbol}
              {totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {t.moneyOutDesc}
            </div>
          </div>
        </div>

        {/* 4. Savings & Expected Pay */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-bold text-slate-700">{t.savingsAndWork}</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-blue-700 tracking-tight">
              {currencySymbol}
              {totalSavings.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {t.workDesc
                .replace('{hours}', totalWorkHours.toFixed(1))
                .replace('{expectedPay}', `${currencySymbol}${totalEstimatedSalary.toFixed(2)}`)}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: RECENT ACTIVITY & WALLETS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Recent Transactions */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t.recentActivity}</h2>
              <p className="text-[11px] text-slate-400">{t.recentActivitySub}</p>
            </div>
            <Link
              to="/transactions"
              className="text-xs text-primary-accent hover:underline font-bold"
            >
              {t.viewAll}
            </Link>
          </div>

          <div className="bg-theme-card rounded-2xl border border-theme divide-y divide-slate-100 overflow-hidden shadow-xs">
            {transactions.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-700">{t.noActivity}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs mx-auto">
                    {language === 'en'
                      ? 'Record your first income or expense to see your live cash flow.'
                      : 'I-click ang button sa ibaba para magtala ng unang benta, sahod, o pamalengke.'}
                  </p>
                </div>
                <button
                  onClick={() => openQuickRecord('expense')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-accent text-white text-xs font-bold shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.recordFirstTx}</span>
                </button>
              </div>
            ) : (
              transactions.slice(0, 6).map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 sm:p-4 flex items-center justify-between hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-emerald-50 text-emerald-700'
                          : tx.type === 'expense'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">
                        {tx.description || tx.category}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {tx.category} • {tx.date}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`text-xs font-black ${
                        tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {currencySymbol}
                      {Number(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-slate-400">{tx.currency}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Wallets & Spending Limits */}
        <div className="space-y-6">
          {/* Wallets Card */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">{t.myWallets}</h2>
              <Link
                to="/wallets"
                className="text-xs text-primary-accent hover:underline font-bold"
              >
                {t.manage}
              </Link>
            </div>

            <div className="space-y-2">
              {wallets.length === 0 ? (
                <div className="p-5 rounded-2xl bg-theme-card border border-dashed border-slate-200 text-center space-y-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
                    <WalletIcon className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-bold text-slate-700">{t.noWallets}</div>
                  <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                    {language === 'en'
                      ? 'Create your first wallet to start tracking across Cash, GCash, Maya, or Bank.'
                      : 'Gumawa ng wallet para sa Cash, GCash, Maya, o Bank.'}
                  </p>
                  <Link
                    to="/wallets"
                    className="inline-flex items-center gap-1 text-xs text-primary-accent font-bold hover:underline pt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.addFirstWallet}</span>
                  </Link>
                </div>
              ) : (
                wallets.slice(0, 3).map((w) => (
                  <div
                    key={w.id}
                    className="p-3.5 rounded-xl bg-theme-card border border-theme flex items-center justify-between hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-primary-accent-light text-primary-accent flex items-center justify-center font-bold text-xs uppercase">
                        {w.type.slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">{w.name}</div>
                        <div className="text-[10px] text-slate-400 capitalize">{w.type.replace('_', ' ')}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-black text-slate-900">
                        {currencySymbol}
                        {Number(w.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                      <div className="text-[10px] text-slate-400">{w.currency}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Spending Limits (Budgets) Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">{t.spendingLimits}</h2>
              <Link
                to="/budgets"
                className="text-xs text-primary-accent hover:underline font-bold"
              >
                {t.viewAll}
              </Link>
            </div>

            <div className="space-y-2">
              {budgets.length === 0 ? (
                <div className="p-4 rounded-xl bg-theme-card border border-dashed border-slate-200 text-center space-y-1.5">
                  <p className="text-xs text-slate-600 font-medium">
                    {t.noBudgets}
                  </p>
                  <Link
                    to="/budgets"
                    className="inline-flex items-center gap-1 text-xs text-primary-accent font-bold hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.setSpendingLimit}</span>
                  </Link>
                </div>
              ) : (
                budgets.slice(0, 2).map((b) => {
                  const spent = transactions
                    .filter((t) => t.type === 'expense' && t.category === b.category)
                    .reduce((sum, t) => sum + Number(t.amount || 0), 0)
                  const percent = Math.min(100, Math.round((spent / b.amount_limit) * 100))
                  const isOver = spent > b.amount_limit

                  return (
                    <div key={b.id} className="p-3 rounded-xl bg-theme-card border border-theme space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-800">{b.category}</span>
                        <span className={isOver ? 'text-rose-600 font-bold' : 'text-slate-600'}>
                          {currencySymbol}{spent.toLocaleString()} / {currencySymbol}{b.amount_limit.toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isOver ? 'bg-rose-500' : percent > 80 ? 'bg-amber-500' : 'bg-primary-accent'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3.5: LIVE OFW CURRENCY EXCHANGE WIDGET */}
      <CurrencyExchangeWidget />

      {/* SECTION 4: CHARTS & VISUAL FORECASTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Cash Flow Comparison */}
        <div className="bg-theme-card p-6 rounded-2xl border border-theme shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary-accent" />
              <h3 className="text-sm font-bold text-slate-900">{t.cashFlowTitle}</h3>
            </div>
            <span className="text-[11px] text-slate-400 capitalize">
              {dateFilter === 'month' ? t.thisMonth : t.allTime}
            </span>
          </div>

          {totalIncome === 0 && totalExpenses === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-slate-300 text-xs gap-2">
              <BarChart3 className="w-8 h-8 opacity-40" />
              <span>Wala pang sapat na records para sa chart na ito.</span>
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    formatter={(val: any) => [
                      `${currencySymbol}${Number(val || 0).toLocaleString()}`,
                      'Halaga',
                    ]}
                  />
                  <Bar dataKey="amount" radius={[10, 10, 0, 0]}>
                    <Cell fill="#1B5E3F" />
                    <Cell fill="#D4AF7C" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 2: Expense by Category */}
        <div className="bg-theme-card p-6 rounded-2xl border border-theme shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-primary-accent" />
              <h3 className="text-sm font-bold text-slate-900">{t.expenseCategoryTitle}</h3>
            </div>
            <span className="text-[11px] text-slate-400">
              {language === 'en' ? 'Distribution' : 'Distribusyon'}
            </span>
          </div>

          {categoryChartData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-slate-300 text-xs gap-2">
              <PieChartIcon className="w-8 h-8 opacity-40" />
              <span>Wala pang naitalang gastos.</span>
            </div>
          ) : (
            <div className="h-56 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryChartData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [
                      `${currencySymbol}${Number(val || 0).toLocaleString()}`,
                      'Nagastos',
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Embedded Quick Record Modal */}
      <QuickRecordModal
        isOpen={isQuickRecordOpen}
        initialType={quickRecordType}
        onClose={() => setIsQuickRecordOpen(false)}
        onSuccess={() => fetchData()}
      />
    </div>
  )
}
