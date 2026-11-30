import React, { useState, useEffect } from 'react'
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  AlertCircle,
  CreditCard,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Bill, Wallet } from '@/types'

const BILL_CATEGORIES = [
  'Utilities (Electricity / Water)',
  'Internet / Telecom',
  'Rent / Housing',
  'Insurance / Health',
  'Subscriptions (Netflix / Spotify)',
  'Loan / Debt Payment',
  'Other Bill',
]

export const CalendarPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth()
  const [bills, setBills] = useState<Bill[]>([])
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Form State
  const [billName, setBillName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [recurrence, setRecurrence] = useState<'monthly' | 'weekly' | 'yearly' | 'once'>('monthly')
  const [category, setCategory] = useState(BILL_CATEGORIES[0])

  // Payment Confirmation Modal State
  const [payingBill, setPayingBill] = useState<Bill | null>(null)
  const [selectedWalletId, setSelectedWalletId] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchData = async () => {
    if (!isConfigured || !user) return
    try {
      // 1. Fetch Bills
      const { data: bData } = await supabase
        .from('bills')
        .select('*')
        .eq('user_id', user.id)
        .order('due_date', { ascending: true })

      if (bData) setBills(bData as Bill[])

      // 2. Fetch Wallets for payment deduct option
      const { data: wData } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)

      if (wData) {
        setWallets(wData as Wallet[])
        if (wData.length > 0 && !selectedWalletId) {
          setSelectedWalletId(wData[0].id)
        }
      }
    } catch (err) {
      console.warn('Error fetching calendar bills:', err)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user, isConfigured])

  // Create Bill
  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const numAmount = parseFloat(amount)
    if (!numAmount || numAmount <= 0) {
      setErrorMessage('Please enter a valid amount.')
      return
    }

    if (!dueDate) {
      setErrorMessage('Please choose a due date.')
      return
    }

    if (!user || !isConfigured) return

    setSubmitting(true)
    try {
      const { error } = await supabase.from('bills').insert({
        user_id: user.id,
        name: billName.trim(),
        amount: numAmount,
        currency: profile?.preferred_currency || 'PHP',
        due_date: dueDate,
        recurrence,
        category,
        is_paid: false,
      })

      if (error) throw error

      setBillName('')
      setAmount('')
      setDueDate('')
      setIsModalOpen(false)
      fetchData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save bill.'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Toggle or Mark Bill as Paid
  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payingBill || !user || !isConfigured) return

    setSubmitting(true)
    try {
      // 1. Update bill status to paid
      const { error } = await supabase
        .from('bills')
        .update({ is_paid: true })
        .eq('id', payingBill.id)

      if (error) throw error

      // 2. Optionally record transaction if wallet selected
      if (selectedWalletId) {
        const wallet = wallets.find((w) => w.id === selectedWalletId)
        if (wallet) {
          await supabase.from('transactions').insert({
            user_id: user.id,
            wallet_id: selectedWalletId,
            type: 'expense',
            amount: payingBill.amount,
            currency: payingBill.currency,
            category: 'Utilities & Bills',
            description: `Payment for ${payingBill.name}`,
            date: new Date().toISOString().split('T')[0],
          })

          // Deduct from wallet
          const updatedBalance = Number(wallet.balance) - Number(payingBill.amount)
          await supabase
            .from('wallets')
            .update({ balance: updatedBalance })
            .eq('id', wallet.id)
        }
      }

      setPayingBill(null)
      fetchData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record bill payment.'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Bill
  const handleDeleteBill = async (id: string) => {
    if (!confirm('Are you sure you want to remove this bill?')) return
    try {
      await supabase.from('bills').delete().eq('id', id)
      fetchData()
    } catch (err) {
      console.warn('Delete bill error:', err)
    }
  }

  // Days remaining calculation helper
  const getDueStatus = (dueDateStr: string, isPaid: boolean) => {
    if (isPaid) {
      return { text: 'Paid', status: 'paid', color: 'bg-emerald-50 text-emerald-700' }
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const due = new Date(dueDateStr)
    due.setHours(0, 0, 0, 0)

    const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 3600 * 24))

    if (diffDays < 0) {
      return {
        text: `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'}`,
        status: 'overdue',
        color: 'bg-rose-50 text-rose-700 font-bold',
      }
    } else if (diffDays === 0) {
      return { text: 'Due Today!', status: 'today', color: 'bg-rose-50 text-rose-700 font-bold' }
    } else if (diffDays <= 3) {
      return {
        text: `Due in ${diffDays} day${diffDays === 1 ? '' : 's'}`,
        status: 'soon',
        color: 'bg-amber-50 text-amber-800 font-bold',
      }
    } else {
      return {
        text: `Due in ${diffDays} days`,
        status: 'upcoming',
        color: 'bg-slate-100 text-slate-700',
      }
    }
  }

  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  const totalUnpaid = bills
    .filter((b) => !b.is_paid)
    .reduce((sum, b) => sum + Number(b.amount || 0), 0)

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-emerald-700 tracking-wider uppercase">
            Phase 5 & 8 Due Dates Calendar
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            Bills & Due Dates Manager
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track recurring utility bills, subscriptions, due dates countdown, and payment status.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Bill</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Total Upcoming Bills</span>
          <div className="text-2xl font-black text-slate-900">{bills.length}</div>
          <span className="text-[11px] text-slate-400 block">Scheduled recurring bills</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Unpaid Total Amount</span>
          <div className="text-2xl font-black text-rose-600">
            {currencySymbol}
            {totalUnpaid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-slate-400 block">Pending payments</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Paid Bills</span>
          <div className="text-2xl font-black text-emerald-700">
            {bills.filter((b) => b.is_paid).length} / {bills.length}
          </div>
          <span className="text-[11px] text-slate-400 block">Settled this period</span>
        </div>
      </div>

      {/* Bills List / Schedule */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs divide-y divide-slate-100">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">Upcoming Bills Timeline</h2>
          </div>
          <span className="text-xs text-slate-400">Organized by due date</span>
        </div>

        {bills.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Clock className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No Scheduled Bills Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              I-lista ang kuryente, tubig, upa, o internet para may paalala si Mama bago mag-due date at hindi maputulan!
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Bill</span>
            </button>
          </div>
        ) : (
          bills.map((bill) => {
            const dueInfo = getDueStatus(bill.due_date, bill.is_paid)

            return (
              <div
                key={bill.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      bill.is_paid ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-900">{bill.name}</h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${dueInfo.color}`}>
                        {dueInfo.text}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {bill.category} • Due: {new Date(bill.due_date).toLocaleDateString()} • {bill.recurrence}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-slate-900">
                      {currencySymbol}
                      {Number(bill.amount).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                      })}
                    </div>
                    <div className="text-[10px] text-slate-400">{bill.currency}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!bill.is_paid ? (
                      <button
                        onClick={() => setPayingBill(bill)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Pay Bill</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-bold px-2 py-1 bg-emerald-50 rounded-lg">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Settled</span>
                      </span>
                    )}

                    <button
                      onClick={() => handleDeleteBill(bill.id)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50"
                      title="Remove bill"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* ================= MODAL: ADD BILL ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Schedule New Bill</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleCreateBill} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bill Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Meralco Kuryente, Maynilad, Converge WiFi"
                  value={billName}
                  onChange={(e) => setBillName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recurrence
                  </label>
                  <select
                    value={recurrence}
                    onChange={(e) =>
                      setRecurrence(e.target.value as 'monthly' | 'weekly' | 'yearly' | 'once')
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                    <option value="yearly">Yearly</option>
                    <option value="once">One-Time</option>
                  </select>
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
                    {BILL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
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
                  {submitting ? 'Saving...' : 'Save Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: PAY BILL ================= */}
      {payingBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Mark Bill as Paid</h3>
              <button
                onClick={() => setPayingBill(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
              <div className="font-bold text-slate-900">{payingBill.name}</div>
              <div className="text-emerald-700 font-extrabold text-sm">
                {currencySymbol}
                {Number(payingBill.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-slate-400">
                Due: {new Date(payingBill.due_date).toLocaleDateString()}
              </div>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-4">
              {wallets.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deduct payment from Wallet:
                  </label>
                  <select
                    value={selectedWalletId}
                    onChange={(e) => setSelectedWalletId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="">Don't deduct from wallet</option>
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({currencySymbol}{Number(w.balance).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPayingBill(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Confirming...' : 'Confirm Paid'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
