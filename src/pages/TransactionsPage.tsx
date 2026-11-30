import React, { useState, useEffect } from 'react'
import {
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  AlertCircle,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Transaction, TransactionType, Wallet } from '@/types'

const CATEGORIES = {
  expense: [
    'Food & Groceries',
    'Utilities & Bills',
    'Transportation',
    'Health & Medical',
    'Personal & Shopping',
    'Family Support',
    'Other Expense',
  ],
  income: [
    'Salary / Wages',
    'Business / Store',
    'Remittance / Allowance',
    'Side Gig / Freelance',
    'Investment / Interest',
    'Other Income',
  ],
}

export const TransactionsPage: React.FC = () => {
  const { user, isConfigured } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [filterType, setFilterType] = useState<string>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Form states
  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [walletId, setWalletId] = useState('')
  const [category, setCategory] = useState(CATEGORIES.expense[0])
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const fetchData = async () => {
    if (!isConfigured || !user) return
    try {
      // Fetch wallets
      const { data: walletData } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)

      if (walletData) {
        setWallets(walletData as Wallet[])
        if (walletData.length > 0 && !walletId) {
          setWalletId(walletData[0].id)
        }
      }

      // Fetch transactions
      const { data: transData, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })

      if (error) throw error
      if (transData) setTransactions(transData as Transaction[])
    } catch (err) {
      console.warn('Error fetching data:', err)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user, isConfigured])

  // Update default category when type changes
  useEffect(() => {
    if (type === 'expense') {
      setCategory(CATEGORIES.expense[0])
    } else if (type === 'income') {
      setCategory(CATEGORIES.income[0])
    }
  }, [type])

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const numAmount = parseFloat(amount)
    if (!numAmount || numAmount <= 0) {
      setErrorMsg('Please enter a valid amount greater than zero.')
      return
    }

    if (!walletId) {
      setErrorMsg('Please select or create a wallet first.')
      return
    }

    if (!isConfigured || !user) {
      setErrorMsg('Supabase is not configured yet. Credentials required in .env.')
      return
    }

    setSubmitting(true)
    try {
      const selectedWallet = wallets.find((w) => w.id === walletId)
      const currency = selectedWallet?.currency || 'PHP'

      // 1. Insert Transaction
      const { error: transError } = await supabase.from('transactions').insert({
        user_id: user.id,
        wallet_id: walletId,
        type,
        amount: numAmount,
        currency,
        category,
        description: description.trim(),
        date,
      })

      if (transError) throw transError

      // 2. Update Wallet balance
      if (selectedWallet) {
        const delta = type === 'income' ? numAmount : -numAmount
        const newBalance = Number(selectedWallet.balance) + delta

        await supabase
          .from('wallets')
          .update({ balance: newBalance })
          .eq('id', walletId)
      }

      setAmount('')
      setDescription('')
      setIsModalOpen(false)
      fetchData()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save transaction'
      setErrorMsg(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteTransaction = async (tx: Transaction) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return
    if (!isConfigured || !user) return

    try {
      // Revert wallet balance
      const wallet = wallets.find((w) => w.id === tx.wallet_id)
      if (wallet) {
        const revertDelta = tx.type === 'income' ? -Number(tx.amount) : Number(tx.amount)
        const updatedBalance = Number(wallet.balance) + revertDelta
        await supabase.from('wallets').update({ balance: updatedBalance }).eq('id', wallet.id)
      }

      const { error } = await supabase.from('transactions').delete().eq('id', tx.id)
      if (error) throw error
      fetchData()
    } catch (err) {
      console.warn('Error deleting transaction:', err)
    }
  }

  const filteredTransactions = transactions.filter((tx) => {
    if (filterType === 'all') return true
    return tx.type === filterType
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Transactions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Record, categorize, and monitor all money in and money out.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setFilterType('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            filterType === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          All ({transactions.length})
        </button>
        <button
          onClick={() => setFilterType('income')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            filterType === 'income'
              ? 'bg-emerald-700 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Income ({transactions.filter((t) => t.type === 'income').length})
        </button>
        <button
          onClick={() => setFilterType('expense')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            filterType === 'expense'
              ? 'bg-rose-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Expenses ({transactions.filter((t) => t.type === 'expense').length})
        </button>
      </div>

      {/* Transactions Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-xs">
        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No Transactions Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Simulang i-record ang bawat pumasok o lumabas na pera para malinaw ang gastusin ni Mama.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record First Transaction</span>
            </button>
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const wallet = wallets.find((w) => w.id === tx.wallet_id)
            return (
              <div
                key={tx.id}
                className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft className="w-5 h-5" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {tx.description || tx.category}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2">
                      <span>{tx.category}</span>
                      <span>•</span>
                      <span>{wallet?.name || 'Wallet'}</span>
                      <span>•</span>
                      <span>{tx.date}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div
                      className={`text-sm font-extrabold ${
                        tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {tx.currency === 'USD' ? '$' : '₱'}
                      {Number(tx.amount).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </div>
                    <div className="text-[10px] text-slate-400">{tx.currency}</div>
                  </div>

                  <button
                    onClick={() => handleDeleteTransaction(tx)}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add Transaction Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Record Transaction</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {wallets.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-2">
                <p className="font-semibold">Kailangan muna ng Wallet!</p>
                <p className="text-[11px]">
                  Gumawa muna ng kahit isang wallet (Cash o E-wallet) bago mag-record ng transaction.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateTransaction} className="space-y-4">
                {/* Type toggle */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setType('expense')}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      type === 'expense'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Expense (Gastos)
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('income')}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      type === 'income'
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Income (Kita/Pera)
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Wallet
                    </label>
                    <select
                      value={walletId}
                      onChange={(e) => setWalletId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.currency} {Number(w.balance).toFixed(2)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    {(type === 'income' ? CATEGORIES.income : CATEGORIES.expense).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description / Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pamalengke, Grocery, Kuryente"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : 'Record Transaction'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
