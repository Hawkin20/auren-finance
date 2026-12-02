import React, { useState, useEffect } from 'react'
import {
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  AlertCircle,
  Trash2,
  Download,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import { downloadFormattedExcel } from '@/lib/exportReport'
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
  const { user, profile, isConfigured } = useAuth()
  const { t } = useLanguage()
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
      setErrorMsg('Please select a wallet to record this transaction against.')
      return
    }

    const selectedWallet = wallets.find((w) => w.id === walletId)
    if (!selectedWallet) {
      setErrorMsg('Selected wallet is invalid.')
      return
    }

    setSubmitting(true)
    try {
      // 1. Insert transaction
      const { error: txError } = await supabase.from('transactions').insert({
        user_id: user!.id,
        wallet_id: walletId,
        type,
        amount: numAmount,
        currency: selectedWallet.currency,
        category,
        description: description.trim() || category,
        date,
      })

      if (txError) throw txError

      // 2. Synchronize wallet balance
      const currentBalance = Number(selectedWallet.balance) || 0
      const newBalance =
        type === 'income' ? currentBalance + numAmount : currentBalance - numAmount

      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('id', walletId)

      if (walletError) throw walletError

      // Reset form
      setAmount('')
      setDescription('')
      setIsModalOpen(false)
      fetchData()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to record transaction'
      setErrorMsg(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteTransaction = async (tx: Transaction) => {
    if (!confirm('Are you sure you want to delete this transaction record?')) return
    if (!isConfigured || !user) return

    try {
      // 1. Revert wallet balance
      const wallet = wallets.find((w) => w.id === tx.wallet_id)
      if (wallet) {
        const currentBalance = Number(wallet.balance) || 0
        const revertedBalance =
          tx.type === 'income'
            ? currentBalance - Number(tx.amount)
            : currentBalance + Number(tx.amount)

        await supabase.from('wallets').update({ balance: revertedBalance }).eq('id', tx.wallet_id)
      }

      // 2. Delete transaction row
      const { error } = await supabase.from('transactions').delete().eq('id', tx.id)
      if (error) throw error

      fetchData()
    } catch (err) {
      console.warn('Error deleting transaction:', err)
    }
  }

  const filteredTransactions = transactions.filter((t) => {
    if (filterType === 'all') return true
    return t.type === filterType
  })

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) return

    const headers = ['Date', 'Type', 'Category', 'Description', 'Wallet', 'Amount']
    const rows = filteredTransactions.map((tx) => {
      const wallet = wallets.find((w) => w.id === tx.wallet_id)
      const safeDesc = `"${(tx.description || '').replace(/"/g, '""')}"`
      const safeCat = `"${(tx.category || '').replace(/"/g, '""')}"`
      const safeWallet = `"${(wallet?.name || 'Wallet').replace(/"/g, '""')}"`
      const signedAmount = tx.type === 'income' ? tx.amount : -Math.abs(Number(tx.amount))
      return [tx.date, tx.type.toUpperCase(), safeCat, safeDesc, safeWallet, signedAmount].join(',')
    })

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `AUREN_MoneyFlow_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleExportExcel = () => {
    if (filteredTransactions.length === 0) return
    const netBalance = totalIncome - totalExpense
    downloadFormattedExcel({
      filename: `AUREN_MoneyFlow_${new Date().toISOString().split('T')[0]}.xls`,
      title: 'Money Flow Report',
      subtitle: 'Income & Expense Statement',
      generatedBy: profile?.full_name || user?.email || '',
      summary: [
        { label: 'Total Money In', value: `+${currencySymbol}${totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: '#15803D' },
        { label: 'Total Money Out', value: `-${currencySymbol}${totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: '#DC2626' },
        { label: 'Net Cash Flow', value: `${netBalance >= 0 ? '+' : '-'}${currencySymbol}${Math.abs(netBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: netBalance >= 0 ? '#1B5E3F' : '#DC2626' },
        { label: 'Total Records', value: `${filteredTransactions.length} entries`, color: '#0F172A' },
      ],
      columns: [
        { header: 'Date', align: 'center' },
        { header: 'Type', align: 'center' },
        { header: 'Category', align: 'left' },
        { header: 'Description / Notes', align: 'left' },
        { header: 'Wallet', align: 'left' },
        { header: `Amount (${currencySymbol})`, align: 'right', isCurrency: true },
      ],
      rows: filteredTransactions.map((tx) => {
        const wallet = wallets.find((w) => w.id === tx.wallet_id)
        const signed = tx.type === 'income' ? Number(tx.amount) : -Math.abs(Number(tx.amount))
        return [
          tx.date,
          tx.type.toUpperCase(),
          tx.category || 'Uncategorized',
          tx.description || tx.category || '-',
          wallet?.name || 'Wallet',
          signed,
        ]
      }),
      footerTotals: ['TOTAL', '', '', '', `${filteredTransactions.length} records`, netBalance],
    })
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-theme-card p-6 rounded-2xl border border-theme shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-primary-accent tracking-wider uppercase">
              Financial Activity
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{t.moneyFlowTitle}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t.moneyFlowSub}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportExcel}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#1B5E3F] text-xs font-bold transition-colors disabled:opacity-40"
            title="Download styled Excel Report (.xls)"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel Report</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors disabled:opacity-40"
            title="Download raw CSV"
          >
            <span>CSV</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-primary-accent transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Money</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Money In */}
        <div className="p-4 rounded-xl bg-theme-card border border-theme shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Money In (Income)</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <ArrowDownLeft className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-emerald-700">
            +{currencySymbol}
            {totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-400">Total received across all wallets</div>
        </div>

        {/* Money Out */}
        <div className="p-4 rounded-xl bg-theme-card border border-theme shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Money Out (Expenses)</span>
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-rose-600">
            -{currencySymbol}
            {totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-400">Total spent across all wallets</div>
        </div>

        {/* Net Flow */}
        <div className="p-4 rounded-xl bg-theme-card border border-theme shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Net Balance</span>
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <Plus className="w-3.5 h-3.5" />
            </div>
          </div>
          <div
            className={`text-xl font-bold ${
              totalIncome - totalExpense >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {currencySymbol}
            {(totalIncome - totalExpense).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-400">Net savings remaining</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setFilterType('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            filterType === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-theme-card border border-theme text-slate-600 hover:bg-slate-50'
          }`}
        >
          All ({transactions.length})
        </button>
        <button
          onClick={() => setFilterType('income')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            filterType === 'income'
              ? 'bg-emerald-700 text-white'
              : 'bg-theme-card border border-theme text-slate-600 hover:bg-slate-50'
          }`}
        >
          Money In ({transactions.filter((t) => t.type === 'income').length})
        </button>
        <button
          onClick={() => setFilterType('expense')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            filterType === 'expense'
              ? 'bg-rose-600 text-white'
              : 'bg-theme-card border border-theme text-slate-600 hover:bg-slate-50'
          }`}
        >
          Money Out ({transactions.filter((t) => t.type === 'expense').length})
        </button>
      </div>

      {/* Transactions List */}
      <div className="bg-theme-card rounded-2xl border border-theme divide-y divide-slate-100 overflow-hidden shadow-xs">
        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Your activity will appear here</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Record your first income or expense to start tracking your cash flow.
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-primary-accent"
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
                      {currencySymbol}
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

      {/* Progressive Disclosure Record Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Money</h3>
                <p className="text-xs text-slate-500">Fast, streamlined entry for income or expense.</p>
              </div>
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
                <p className="font-semibold">Wallet Required</p>
                <p className="text-[11px]">
                  You must create at least one wallet (Cash, GCash, Bank) before recording a transaction.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateTransaction} className="space-y-4">
                {/* 1. Money Out vs Money In Toggle */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setType('expense')}
                    className={`py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                      type === 'expense'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Money Out (Expense)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('income')}
                    className={`py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                      type === 'income'
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    <span>Money In (Income)</span>
                  </button>
                </div>

                {/* 2. Amount Input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-lg font-extrabold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                {/* 3. Wallet and Date */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Wallet
                    </label>
                    <select
                      value={walletId}
                      onChange={(e) => setWalletId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({currencySymbol}{Number(w.balance).toFixed(2)})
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

                {/* 4. Category */}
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

                {/* 5. Optional Note */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Note / Description (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Groceries, Allowance, Electric bill"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                {/* Submit button */}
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
                    className="px-4 py-2 rounded-lg bg-primary-accent text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : 'Confirm Transaction'}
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
