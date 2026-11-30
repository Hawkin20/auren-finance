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
import { supabase } from '@/lib/supabase'
import { TrialCountdownBanner } from '@/components/ui/TrialCountdownBanner'
import type { Wallet, Transaction, SavingsGoal, AttendanceRecord, Budget } from '@/types'

const CHART_COLORS = ['#059669', '#0284c7', '#7c3aed', '#e11d48', '#d97706', '#10b981', '#64748b']

export const DashboardPage: React.FC = () => {
  const { user, profile, isConfigured, accountStatus, refreshProfile } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [dateFilter, setDateFilter] = useState<'month' | 'all'>('month')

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
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  // Chart Data: Cash Flow Comparison
  const comparisonData = [
    { name: 'Money In', amount: totalIncome },
    { name: 'Money Out', amount: totalExpenses },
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

  return (
    <div className="space-y-6">
      {/* 1. Server-Authoritative Live Trial Banner (Compact) */}
      {accountStatus === 'trial_active' && (
        <TrialCountdownBanner
          expiresAt={profile?.trial_expires_at || profile?.trial_ends_at}
          onExpire={() => refreshProfile()}
        />
      )}

      {/* SECTION 1: HEADER & QUICK ACTIONS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-theme-card p-6 rounded-2xl border border-theme shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-primary-accent tracking-wider uppercase">
              Personal Overview
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-[11px] text-slate-500 font-medium">{todayFormatted}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            {greeting}, {profile?.full_name ? profile.full_name.split(' ')[0] : 'friend'} 👋
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Everything in your life and finances, organized in one calm place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Timeframe Toggle */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setDateFilter('month')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                dateFilter === 'month' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setDateFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                dateFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              All Time
            </button>
          </div>

          {/* Quick Work Shift Button */}
          <Link
            to="/work"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Clock In / Work</span>
          </Link>

          {/* Quick Add Transaction Button */}
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-primary-accent transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Money</span>
          </Link>
        </div>
      </div>

      {/* SECTION 2: 4 MULTI-METRIC SIMPLIFIED KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. My Balance */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-semibold text-slate-700">My Balance</span>
            <div className="p-2 rounded-xl bg-primary-accent-light text-primary-accent">
              <WalletIcon className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {currencySymbol}
              {totalBalance.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Across {wallets.length} {wallets.length === 1 ? 'wallet' : 'wallets'}
            </div>
          </div>
        </div>

        {/* 2. Money In */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-semibold text-slate-700">Money In</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 tracking-tight">
              +{currencySymbol}
              {totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {dateFilter === 'month' ? 'Received this month' : 'Total money received'}
            </div>
          </div>
        </div>

        {/* 3. Money Out */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-semibold text-slate-700">Money Out</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-rose-600 tracking-tight">
              -{currencySymbol}
              {totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {dateFilter === 'month' ? 'Spent this month' : 'Total money spent'}
            </div>
          </div>
        </div>

        {/* 4. Savings & Expected Pay */}
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span className="font-semibold text-slate-700">Savings & Work</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-blue-700 tracking-tight">
              {currencySymbol}
              {totalSavings.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {totalWorkHours.toFixed(1)} hrs worked • {currencySymbol}
              {totalEstimatedSalary.toFixed(2)} expected pay
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: RECENT ACTIVITY, SPENDING LIMITS & UPCOMING BILLS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Recent Transactions */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Activity</h2>
              <p className="text-[11px] text-slate-400">Latest money in and money out</p>
            </div>
            <Link
              to="/transactions"
              className="text-xs text-primary-accent hover:underline font-semibold"
            >
              View all
            </Link>
          </div>

          <div className="bg-theme-card rounded-2xl border border-theme divide-y divide-slate-100 overflow-hidden shadow-xs">
            {transactions.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Your activity will appear here</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs mx-auto">
                    Record your first income or expense to see your live cash flow.
                  </p>
                </div>
                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record Transaction</span>
                </Link>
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
                      className={`text-xs font-extrabold ${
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

        {/* Column 2: Wallets & Upcoming Bills Side Panel */}
        <div className="space-y-6">
          {/* Wallets Card */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">My Wallets</h2>
              <Link
                to="/wallets"
                className="text-xs text-primary-accent hover:underline font-semibold"
              >
                Manage
              </Link>
            </div>

            <div className="space-y-2">
              {wallets.length === 0 ? (
                <div className="p-5 rounded-2xl bg-theme-card border border-dashed border-slate-200 text-center space-y-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
                    <WalletIcon className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-bold text-slate-700">Your money has no home yet</div>
                  <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                    Create your first wallet (Cash, GCash, Bank) to start tracking your balance.
                  </p>
                  <Link
                    to="/wallets"
                    className="inline-flex items-center gap-1 text-xs text-primary-accent font-bold hover:underline pt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create First Wallet</span>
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
                      <div className="text-xs font-bold text-slate-900">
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
              <h2 className="text-sm font-bold text-slate-900">Spending Limits</h2>
              <Link
                to="/budgets"
                className="text-xs text-primary-accent hover:underline font-semibold"
              >
                View all
              </Link>
            </div>

            <div className="space-y-2">
              {budgets.length === 0 ? (
                <div className="p-4 rounded-xl bg-theme-card border border-dashed border-slate-200 text-center space-y-1.5">
                  <p className="text-xs text-slate-600 font-medium">
                    Set a spending limit to keep your finances organized.
                  </p>
                  <Link
                    to="/budgets"
                    className="inline-flex items-center gap-1 text-xs text-primary-accent font-bold hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Set Spending Limit</span>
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
                        <span className={isOver ? 'text-rose-600' : 'text-slate-600'}>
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

      {/* SECTION 4: CHARTS & VISUAL FORECASTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Cash Flow Comparison */}
        <div className="bg-theme-card p-6 rounded-2xl border border-theme shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary-accent" />
              <h3 className="text-sm font-bold text-slate-900">Cash Flow Comparison</h3>
            </div>
            <span className="text-[11px] text-slate-400 capitalize">
              {dateFilter === 'month' ? 'This Month' : 'All Time'}
            </span>
          </div>

          {totalIncome === 0 && totalExpenses === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-slate-300 text-xs gap-2">
              <BarChart3 className="w-8 h-8 opacity-40" />
              <span>No cash flow recorded for this period yet.</span>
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
                      'Amount',
                    ]}
                  />
                  <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                    <Cell fill="#059669" />
                    <Cell fill="#ef4444" />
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
              <h3 className="text-sm font-bold text-slate-900">Expenses by Category</h3>
            </div>
            <span className="text-[11px] text-slate-400">Distribution</span>
          </div>

          {categoryChartData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-slate-300 text-xs gap-2">
              <PieChartIcon className="w-8 h-8 opacity-40" />
              <span>No expense transactions recorded yet.</span>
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
                      'Spent',
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
