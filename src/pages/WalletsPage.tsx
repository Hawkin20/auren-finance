import React, { useState, useEffect } from 'react'
import { Plus, Wallet as WalletIcon, Trash2, AlertCircle, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import type { Wallet, WalletType, CurrencyCode } from '@/types'

export const WalletsPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth()
  const { t } = useLanguage()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Form states
  const [name, setName] = useState('')
  const [type, setType] = useState<WalletType>('e_wallet')
  const [balance, setBalance] = useState('')
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.preferred_currency || 'PHP')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const fetchWallets = async () => {
    if (!isConfigured || !user) return
    try {
      const { data, error } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      if (data) setWallets(data as Wallet[])
    } catch (err: unknown) {
      console.warn('Error fetching wallets:', err)
    }
  }

  useEffect(() => {
    fetchWallets()
  }, [user, isConfigured])

  const handleCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!name.trim()) {
      setErrorMsg('Please enter a wallet name.')
      return
    }

    if (!isConfigured || !user) {
      setErrorMsg('Supabase backend is not configured yet.')
      return
    }

    setSubmitting(true)
    try {
      const { error } = await supabase.from('wallets').insert({
        user_id: user.id,
        name: name.trim(),
        type,
        balance: parseFloat(balance) || 0,
        currency,
      })

      if (error) throw error

      setName('')
      setBalance('')
      setIsModalOpen(false)
      fetchWallets()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create wallet'
      setErrorMsg(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteWallet = async (walletId: string) => {
    if (!confirm('Are you sure you want to remove this wallet?')) return
    if (!isConfigured || !user) return

    try {
      const { error } = await supabase.from('wallets').delete().eq('id', walletId)
      if (error) throw error
      fetchWallets()
    } catch (err) {
      console.warn('Delete failed:', err)
    }
  }

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0)
  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-theme-card p-6 rounded-2xl border border-theme shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-primary-accent tracking-wider uppercase">
              Accounts & Storage
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{t.walletsTitle}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t.walletsSub}
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-primary-accent transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Wallet</span>
        </button>
      </div>

      {/* Helper Banner */}
      <div className="p-4 rounded-xl bg-theme-card border border-theme flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-primary-accent shrink-0" />
          <span>
            <strong>Manual Tracking Protection:</strong> These are private, manually tracked accounts. AUREN never asks for or stores your bank passwords or credentials.
          </span>
        </div>
        <div className="text-right font-bold text-slate-900 shrink-0">
          Total: {currencySymbol}{totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </div>
      </div>

      {/* Wallet Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {wallets.length === 0 ? (
          <div className="col-span-full p-10 rounded-2xl bg-theme-card border border-dashed border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
              <WalletIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Your money has no home yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Create your first wallet to start tracking your balance across Cash, GCash, Maya, or Bank accounts.
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-primary-accent"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Wallet</span>
            </button>
          </div>
        ) : (
          wallets.map((wallet) => (
            <div
              key={wallet.id}
              className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-accent-light text-primary-accent flex items-center justify-center font-bold text-xs uppercase">
                    {wallet.type.slice(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{wallet.name}</h4>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                      {wallet.type.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteWallet(wallet.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Remove wallet"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Available Balance</span>
                <div className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  {currencySymbol}
                  {Number(wallet.balance).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span>Currency: {wallet.currency}</span>
                <span className="font-semibold text-primary-accent">Manual Account</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Wallet Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create New Wallet</h3>
                <p className="text-xs text-slate-500">Add an account or cash location to store funds.</p>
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

            <form onSubmit={handleCreateWallet} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Wallet Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cash on Hand, GCash, BDO Savings"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as WalletType)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="e_wallet">E-Wallet (GCash / Maya)</option>
                    <option value="cash">Cash on Hand</option>
                    <option value="bank">Bank Account</option>
                    <option value="savings">Savings Account</option>
                    <option value="other">Other Account</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="PHP">PHP (₱)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="SGD">SGD (S$)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Balance
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  How much money is currently in this account right now.
                </span>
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
                  className="px-4 py-2 rounded-lg bg-primary-accent text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Wallet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
