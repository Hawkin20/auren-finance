import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Wallet as WalletIcon,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  AlertCircle,
  PiggyBank,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Wallet, Transaction } from '@/types'

export const DashboardPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])

  useEffect(() => {
    if (!isConfigured || !user) {
      setWallets([])
      setTransactions([])
      return
    }

    const fetchData = async () => {
      try {
        // Fetch Wallets
        const { data: walletData } = await supabase
          .from('wallets')
          .select('*')
          .eq('user_id', user.id)

        if (walletData) {
          setWallets(walletData as Wallet[])
        }

        // Fetch Recent Transactions
        const { data: transData } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', user.id)
          .order('date', { ascending: false })
          .limit(10)

        if (transData) {
          setTransactions(transData as Transaction[])
        }
      } catch (err) {
        console.warn('Error fetching dashboard data:', err)
      }
    }

    fetchData()
  }, [user, isConfigured])

  // Real calculations
  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0)
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-emerald-700 tracking-wider uppercase">
            AUREN Overview
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            {profile?.full_name ? `Welcome back, ${profile.full_name}` : 'Welcome to AUREN Finance'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time financial status, personal wallets, and balance monitoring.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Transaction</span>
          </Link>
          <Link
            to="/wallets"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <WalletIcon className="w-3.5 h-3.5 text-slate-500" />
            <span>Manage Wallets</span>
          </Link>
        </div>
      </div>

      {/* Supabase Notice if not configured */}
      {!isConfigured && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-900 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h4 className="font-semibold text-amber-950">
              Supabase Database Connection Pending
            </h4>
            <p className="text-amber-800 leading-relaxed">
              To record real transactions, create Supabase tables using our migration script and add your credentials to <code className="bg-amber-100/80 px-1 py-0.5 rounded font-mono font-medium">.env</code>. The interface strictly adheres to non-fabrication principles (no fake numbers).
            </p>
          </div>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              {totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Across {wallets.length} active {wallets.length === 1 ? 'wallet' : 'wallets'}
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
              {totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Total pumasok na pera
            </div>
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
              {totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Total lumabas na pera
            </div>
          </div>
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
                  Gumawa ng Cash, GCash, Maya, o Bank Account para ma-track kung saan nakalagay ang pera mo.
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
              transactions.map((tx) => (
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
