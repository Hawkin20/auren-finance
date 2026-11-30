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
import type { Wallet, Transaction, SavingsGoal, AttendanceRecord } from '@/types'

const CHART_COLORS = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#f59e0b', '#ef4444', '#8b5cf6']

export const DashboardPage: React.FC = () => {
  const { user, profile, isConfigured, accountStatus, refreshProfile } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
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

      // 3. Fetch Savings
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

  // Chart Data 1: Income vs Expense
  const comparisonData = [
    { name: 'Income', amount: totalIncome },
    { name: 'Expense', amount: totalExpenses },
  ]

  // Chart Data 2: Expense Categories Breakdown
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
      {/* 1. Server-Authoritative Live Trial Banner */}
      {accountStatus === 'trial_active' && (
        <TrialCountdownBanner
          expiresAt={profile?.trial_expires_at || profile?.trial_ends_at}
          onExpire={() => refreshProfile()}
        />
      )}

      {/* Top Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-emerald-700 tracking-wider uppercase">
            AUREN Dynamic Overview
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            {profile?.full_name ? `Welcome back, ${profile.full_name}` : 'Welcome to AUREN Finance'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time financial status, cross-module synchronization, and live trackers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Date Filter Toggle */}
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

          <Link
            to="/transactions"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Transaction</span>
          </Link>
        </div>
      </div>

      {/* 4 Multi-Metric Synchronized KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Available Balance */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Available Balance</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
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
              Across {wallets.length} active wallets
            </div>
          </div>
        </div>

        {/* Total Income */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Recorded Income</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 tracking-tight">
              +{currencySymbol}
              {totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Cash in this period</div>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Recorded Expenses</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-rose-600 tracking-tight">
              -{currencySymbol}
              {totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Cash out this period</div>
          </div>
        </div>

        {/* Savings & Salary Sync */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Savings & Work Tracked</span>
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
              {totalWorkHours.toFixed(1)} hrs worked ({currencySymbol}
              {totalEstimatedSalary.toFixed(2)} salary)
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Visual Charts Grid (Section D) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Cash Flow Comparison */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-700" />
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
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-emerald-700" />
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

      {/* Main Grid: Wallets Overview & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Wallets Summary */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">Your Wallets</h2>
            <Link
              to="/wallets"
              className="text-xs text-emerald-700 hover:text-emerald-800 font-medium"
            >
              View all
            </Link>
          </div>

          <div className="space-y-2.5">
            {wallets.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white border border-dashed border-slate-200 text-center space-y-2">
                <PiggyBank className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-xs font-semibold text-slate-700">No Wallets Yet</div>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  Gumawa ng Cash, GCash, Maya, o Bank Account para ma-track ang pera ni Mama.
                </p>
                <Link
                  to="/wallets"
                  className="inline-flex items-center gap-1 text-xs text-emerald-700 font-semibold hover:underline pt-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Wallet
                </Link>
              </div>
            ) : (
              wallets.map((wallet) => (
                <div
                  key={wallet.id}
                  className="p-4 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between hover:border-emerald-300 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs uppercase">
                      {wallet.type.slice(0, 2)}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">{wallet.name}</div>
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                        {wallet.type}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-extrabold text-slate-900">
                      {currencySymbol}
                      {Number(wallet.balance).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                      })}
                    </div>
                    <div className="text-[10px] text-slate-400">{wallet.currency}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Recent Transactions */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">Recent Transactions</h2>
            <Link
              to="/transactions"
              className="text-xs text-emerald-700 hover:text-emerald-800 font-medium"
            >
              View all
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-xs">
            {transactions.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-xs font-semibold text-slate-700">No Transactions Recorded</div>
                <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                  Wala pang transactions na naitala. I-click ang <strong>New Transaction</strong> para mag-record ng kita o gastos.
                </p>
              </div>
            ) : (
              transactions.slice(0, 8).map((tx) => (
                <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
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
      </div>
    </div>
  )
}
