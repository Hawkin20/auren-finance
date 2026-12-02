import React, { useState, useEffect } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
  Wallet as WalletIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import type { Wallet, TransactionType } from '@/types'

const FRIENDLY_CATEGORIES = {
  expense: [
    { en: '🛒 Food & Groceries', fil: '🛒 Pamalengke / Pagkain', name: 'Food & Groceries' },
    { en: '💡 Utilities & Bills', fil: '💡 Kuryente & Tubig', name: 'Utilities & Bills' },
    { en: '🚗 Transportation', fil: '🚗 Pamasahe & Gas', name: 'Transportation' },
    { en: '💊 Health & Medical', fil: '💊 Gamot & Checkup', name: 'Health & Medical' },
    { en: '🛍️ Personal / Shopping', fil: '🛍️ Personal / Shopping', name: 'Personal & Shopping' },
    { en: '👨‍👩‍👧 Family Support', fil: '👨‍👩‍👧 Tulong sa Pamilya', name: 'Family Support' },
    { en: '📦 Other Expense', fil: '📦 Iba pang Gastos', name: 'Other Expense' },
  ],
  income: [
    { en: '💰 Salary / Wages', fil: '💰 Sahod / Sweldo', name: 'Salary / Wages' },
    { en: '🏪 Business / Store', fil: '🏪 Benta / Business', name: 'Business / Store' },
    { en: '📦 Remittance / Allowance', fil: '📦 Padala / Allowance', name: 'Remittance / Allowance' },
    { en: '💼 Side Gig / Freelance', fil: '💼 Sideline / Freelance', name: 'Side Gig / Freelance' },
    { en: '📈 Other Income', fil: '📈 Iba pang Kita', name: 'Other Income' },
  ],
}

interface QuickRecordModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  initialType?: TransactionType
}

export const QuickRecordModal: React.FC<QuickRecordModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialType = 'expense',
}) => {
  const { user, profile } = useAuth()
  const { language } = useLanguage()
  const isEn = language === 'en'
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [type, setType] = useState<TransactionType>(initialType)
  const [amount, setAmount] = useState('')
  const [walletId, setWalletId] = useState('')
  const [category, setCategory] = useState(FRIENDLY_CATEGORIES.expense[0].name)
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successToast, setSuccessToast] = useState<string | null>(null)

  useEffect(() => {
    if (initialType) setType(initialType)
  }, [initialType])

  useEffect(() => {
    if (!user) return
    supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (data && data.length > 0) {
          setWallets(data as Wallet[])
          if (!walletId) setWalletId(data[0].id)
        }
      })
  }, [user, isOpen])

  useEffect(() => {
    if (type === 'expense') {
      setCategory(FRIENDLY_CATEGORIES.expense[0].name)
    } else {
      setCategory(FRIENDLY_CATEGORIES.income[0].name)
    }
  }, [type])

  if (!isOpen) return null

  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  const handleAddPreset = (val: number) => {
    const current = parseFloat(amount) || 0
    setAmount((current + val).toString())
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const numAmount = parseFloat(amount)
    if (!numAmount || numAmount <= 0) {
      setErrorMsg(isEn ? 'Please enter a valid amount greater than zero.' : 'Maglagay ng tamang amount na higit sa zero.')
      return
    }

    if (!walletId) {
      setErrorMsg('Pumili ng wallet kung saan ibabawas o idadagdag ang pera.')
      return
    }

    const selectedWallet = wallets.find((w) => w.id === walletId)
    if (!selectedWallet) {
      setErrorMsg('Invalid wallet napili.')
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

      setSuccessToast(
        isEn
          ? `Saved ${currencySymbol}${numAmount.toLocaleString()}! 🎉`
          : `Na-save na ang ${currencySymbol}${numAmount.toLocaleString()}! 🎉`
      )
      setTimeout(() => {
        setSuccessToast(null)
        setAmount('')
        setDescription('')
        onClose()
        if (onSuccess) onSuccess()
      }, 1000)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to record transaction'
      setErrorMsg(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {type === 'income'
                ? (isEn ? '🟢 Record Income' : '🟢 Pumasok na Pera')
                : (isEn ? '🔴 Record Expense' : '🔴 Gumastos / Bawas')}
            </h3>
            <p className="text-xs text-slate-400">
              {isEn ? 'Quickly log your income or daily expenses.' : 'Mabilisang pag-record ng pera at gastos.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center text-xs font-bold"
          >
            ✕
          </button>
        </div>

        {/* Success Toast */}
        {successToast && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-bounce">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {wallets.length === 0 ? (
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs text-center space-y-2">
            <WalletIcon className="w-8 h-8 text-amber-600 mx-auto" />
            <h4 className="font-bold">{isEn ? 'Wallet Required!' : 'Kailangan muna ng Wallet!'}</h4>
            <p className="text-[11px] text-amber-800">
              {isEn
                ? 'Go to the Wallets page first to add Cash on Hand, GCash, or a Bank account.'
                : 'Pumunta muna sa Wallets page para mag-add ng Cash on Hand, GCash, o Bank account.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Main Type Selector (Tab) */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
              <button
                type="button"
                onClick={() => setType('expense')}
                className={`py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  type === 'expense'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>{isEn ? 'Expense (Out)' : 'Gastos (Out)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setType('income')}
                className={`py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  type === 'income'
                    ? 'bg-emerald-700 text-white shadow-md shadow-emerald-700/20'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>{isEn ? 'Income (In)' : 'Pumasok (In)'}</span>
              </button>
            </div>

            {/* 2. Amount Input with Quick Tap Presets */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isEn ? 'Amount' : 'Magkano? (Amount)'}
              </label>
              <div className="relative">
                <span className="text-xl font-black text-slate-400 absolute left-4 top-3">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 text-2xl font-black border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {/* Quick Add Presets (+50, +100, +500, +1000) */}
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[10px] text-slate-400 font-semibold">Quick tap:</span>
                {[50, 100, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddPreset(preset)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition-colors"
                  >
                    +{preset}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Wallet Picker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isEn ? 'Select Wallet' : 'Piliin ang Wallet'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {wallets.map((w) => {
                  const isSelected = walletId === w.id
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWalletId(w.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 truncate">{w.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {currencySymbol}{Number(w.balance).toLocaleString()}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 4. Category Chips */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isEn ? 'Category' : 'Para saan ito? (Category)'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(type === 'income' ? FRIENDLY_CATEGORIES.income : FRIENDLY_CATEGORIES.expense).map(
                  (cat) => {
                    const isSelected = category === cat.name
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => setCategory(cat.name)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                          isSelected
                            ? 'bg-slate-900 text-white font-bold shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {isEn ? cat.en : cat.fil}
                      </button>
                    )
                  }
                )}
              </div>
            </div>

            {/* 5. Date and Optional Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isEn ? 'Date' : 'Petsa (Date)'}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isEn ? 'Note (Optional)' : 'Note / Detalye (Optional)'}
                </label>
                <input
                  type="text"
                  placeholder={isEn ? 'e.g. Groceries, Jollibee' : 'Hal. Palengke, Jollibee'}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                {isEn ? 'Cancel' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-primary-accent text-white text-xs font-bold shadow-primary-accent disabled:opacity-50"
              >
                {submitting
                  ? (isEn ? 'Saving...' : 'Sine-save...')
                  : (isEn ? 'Save Record ✓' : 'I-save ang Record ✓')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
