import React, { useState, useEffect } from 'react'
import { Plus, Wallet as WalletIcon, Trash2, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Wallet, WalletType, CurrencyCode } from '@/types'

export const WalletsPage: React.FC = () => {
  const { user, isConfigured } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Form states
  const [name, setName] = useState('')
  const [type, setType] = useState<WalletType>('e_wallet')
  const [balance, setBalance] = useState('')
  const [currency, setCurrency] = useState<CurrencyCode>('PHP')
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
      setErrorMsg(
        'Supabase backend is not configured yet. Add credentials in .env to persist wallets to the database.'
      )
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Wallets & Accounts</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your physical cash, e-wallets (GCash, Maya), bank accounts, and savings.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Wallet</span>
        </button>
      </div>

      {/* Wallet Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {wallets.length === 0 ? (
          <div className="col-span-full p-8 rounded-2xl bg-white border border-dashed border-slate-200 text-center space-y-3">
            <WalletIcon className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No Wallets Configured</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Simulan sa pagdagdag ng mga account kung saan nakatabi ang pera ni Mama tulad ng Cash on Hand, GCash, o Bank Savings.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Wallet Now</span>
            </button>
          </div>
        ) : (
          wallets.map((wallet) => (
            <div
              key={wallet.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-300 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs uppercase">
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

              <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
                <span className="text-xs text-slate-400 font-medium">Balance</span>
                <div className="text-lg font-extrabold text-slate-900">
                  {wallet.currency === 'USD' ? '$' : '₱'}
                  {Number(wallet.balance).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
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
              <h3 className="text-base font-bold text-slate-900">Create New Wallet</h3>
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
                  placeholder="e.g. GCash, Cash Wallet, BDO Savings"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Wallet Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as WalletType)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="e_wallet">E-Wallet (GCash, Maya)</option>
                    <option value="cash">Physical Cash</option>
                    <option value="bank">Bank Account</option>
                    <option value="savings">Savings Account</option>
                    <option value="other">Other</option>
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
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Starting Balance
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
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
                  {submitting ? 'Saving...' : 'Save Wallet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
