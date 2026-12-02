import React, { useState, useEffect } from 'react'
import {
  Plus,
  PieChart,
  PiggyBank,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  AlertCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import type { Budget, SavingsGoal, Transaction } from '@/types'

const EXPENSE_CATEGORIES = [
  'Food & Groceries',
  'Utilities & Bills',
  'Transportation',
  'Health & Medical',
  'Personal & Shopping',
  'Family Support',
  'Other Expense',
]

export const BudgetsPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth()
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState<'budgets' | 'savings'>('budgets')
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])

  // Budget Modal State
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false)
  const [budgetCategory, setBudgetCategory] = useState(EXPENSE_CATEGORIES[0])
  const [budgetLimit, setBudgetLimit] = useState('')
  const [budgetPeriod, setBudgetPeriod] = useState<'monthly' | 'weekly'>('monthly')

  // Savings Modal State
  const [isSavingsModalOpen, setIsSavingsModalOpen] = useState(false)
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalCurrent, setGoalCurrent] = useState('')
  const [goalDate, setGoalDate] = useState('')

  // Contribution Modal State
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null)
  const [contribAmount, setContribAmount] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchData = async () => {
    if (!isConfigured || !user) return
    try {
      // 1. Fetch Budgets
      const { data: bData } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)

      if (bData) setBudgets(bData as Budget[])

      // 2. Fetch Savings Goals
      const { data: sData } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (sData) setSavingsGoals(sData as SavingsGoal[])

      // 3. Fetch this month's transactions to compute actual spending
      const firstDayOfMonth = new Date()
      firstDayOfMonth.setDate(1)
      const startDateStr = firstDayOfMonth.toISOString().split('T')[0]

      const { data: tData } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDateStr)

      if (tData) setTransactions(tData as Transaction[])
    } catch (err) {
      console.warn('Error fetching budgets data:', err)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user, isConfigured])

  // Helper to calculate total spent in a category this month
  const getCategorySpent = (category: string) => {
    return transactions
      .filter((t) => t.type === 'expense' && t.category === category)
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  }

  // Create Budget
  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const limit = parseFloat(budgetLimit)
    if (!limit || limit <= 0) {
      setErrorMessage('Please enter a valid budget amount.')
      return
    }

    if (!user || !isConfigured) return

    setSubmitting(true)
    try {
      const { error } = await supabase.from('budgets').insert({
        user_id: user.id,
        category: budgetCategory,
        amount_limit: limit,
        currency: profile?.preferred_currency || 'PHP',
        period: budgetPeriod,
      })

      if (error) throw error

      setBudgetLimit('')
      setIsBudgetModalOpen(false)
      fetchData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save budget.'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Budget
  const handleDeleteBudget = async (id: string) => {
    if (!confirm('Are you sure you want to delete this budget?')) return
    try {
      await supabase.from('budgets').delete().eq('id', id)
      fetchData()
    } catch (err) {
      console.warn('Delete budget error:', err)
    }
  }

  // Create Savings Goal
  const handleCreateSavingsGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const target = parseFloat(goalTarget)
    if (!target || target <= 0) {
      setErrorMessage('Please enter a valid target amount.')
      return
    }

    if (!user || !isConfigured) return

    setSubmitting(true)
    try {
      const { error } = await supabase.from('savings_goals').insert({
        user_id: user.id,
        name: goalName.trim(),
        target_amount: target,
        current_amount: parseFloat(goalCurrent) || 0,
        currency: profile?.preferred_currency || 'PHP',
        target_date: goalDate || null,
        is_completed: false,
      })

      if (error) throw error

      setGoalName('')
      setGoalTarget('')
      setGoalCurrent('')
      setGoalDate('')
      setIsSavingsModalOpen(false)
      fetchData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save savings goal.'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Contribute to Savings Goal
  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGoal || !user || !isConfigured) return

    const addVal = parseFloat(contribAmount)
    if (!addVal || addVal <= 0) return

    setSubmitting(true)
    try {
      const updatedTotal = Number(selectedGoal.current_amount) + addVal
      const isNowCompleted = updatedTotal >= Number(selectedGoal.target_amount)

      const { error } = await supabase
        .from('savings_goals')
        .update({
          current_amount: updatedTotal,
          is_completed: isNowCompleted,
        })
        .eq('id', selectedGoal.id)

      if (error) throw error

      setSelectedGoal(null)
      setContribAmount('')
      fetchData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Contribution failed.'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteGoal = async (id: string) => {
    if (!confirm('Are you sure you want to remove this savings goal?')) return
    try {
      await supabase.from('savings_goals').delete().eq('id', id)
      fetchData()
    } catch (err) {
      console.warn('Delete goal error:', err)
    }
  }

  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-emerald-700 tracking-wider uppercase">
            Phase 5 Financial Planning
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            {t.budgetsTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t.budgetsSub}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'budgets' ? (
            <button
              onClick={() => setIsBudgetModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Set Category Budget</span>
            </button>
          ) : (
            <button
              onClick={() => setIsSavingsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Savings Goal</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 bg-slate-200/60 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('budgets')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'budgets'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <PieChart className="w-4 h-4 text-emerald-700" />
          <span>Category Budgets ({budgets.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('savings')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'savings'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <PiggyBank className="w-4 h-4 text-emerald-700" />
          <span>Savings Goals ({savingsGoals.length})</span>
        </button>
      </div>

      {/* ================= TAB 1: CATEGORY BUDGETS ================= */}
      {activeTab === 'budgets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.length === 0 ? (
            <div className="col-span-full p-10 rounded-2xl bg-white border border-dashed border-slate-200 text-center space-y-3">
              <PieChart className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">No Category Budgets Configured</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Maglagay ng limitasyon sa bawat gastos (hal. ₱10,000 sa Pagkain/Grocery) para malaman agad kung sumosobra na.
              </p>
              <button
                onClick={() => setIsBudgetModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Your First Budget</span>
              </button>
            </div>
          ) : (
            budgets.map((b) => {
              const spent = getCategorySpent(b.category)
              const limit = Number(b.amount_limit)
              const percent = Math.min(Math.round((spent / limit) * 100), 100)
              const remaining = limit - spent

              const isOver = spent > limit
              const isWarning = percent >= 75 && !isOver

              return (
                <div
                  key={b.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                        {b.period}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{b.category}</h4>
                    </div>

                    <div className="flex items-center gap-1">
                      {isOver && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px]">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Over</span>
                        </span>
                      )}
                      {isWarning && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px]">
                          <span>Near Limit</span>
                        </span>
                      )}
                      {!isOver && !isWarning && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                          <span>On Track</span>
                        </span>
                      )}
                      <button
                        onClick={() => handleDeleteBudget(b.id)}
                        className="p-1 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 ml-1"
                        title="Delete budget"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOver ? 'bg-rose-600' : isWarning ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-medium text-slate-500">
                      <span>Spent: {currencySymbol}{spent.toLocaleString()}</span>
                      <span>Cap: {currencySymbol}{limit.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-xs flex items-center justify-between">
                    <span className="text-slate-400">Remaining</span>
                    <span
                      className={`font-extrabold ${
                        isOver ? 'text-rose-600 font-black' : 'text-slate-800'
                      }`}
                    >
                      {remaining < 0 ? '-' : ''}
                      {currencySymbol}
                      {Math.abs(remaining).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ================= TAB 2: SAVINGS GOALS ================= */}
      {activeTab === 'savings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savingsGoals.length === 0 ? (
            <div className="col-span-full p-10 rounded-2xl bg-white border border-dashed border-slate-200 text-center space-y-3">
              <PiggyBank className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">No Savings Goals Set</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Gumawa ng ipon tracker para sa Emergency Fund, gamit sa bahay, o pangarap na travel ni Mama!
              </p>
              <button
                onClick={() => setIsSavingsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Savings Target</span>
              </button>
            </div>
          ) : (
            savingsGoals.map((g) => {
              const current = Number(g.current_amount || 0)
              const target = Number(g.target_amount || 1)
              const percent = Math.min(Math.round((current / target) * 100), 100)
              const isDone = current >= target

              return (
                <div
                  key={g.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{g.name}</h4>
                      {g.target_date && (
                        <span className="text-[10px] text-slate-400">
                          Target by {new Date(g.target_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {isDone && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Achieved!</span>
                        </span>
                      )}
                      <button
                        onClick={() => handleDeleteGoal(g.id)}
                        className="p-1 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 ml-1"
                        title="Remove goal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="font-bold text-slate-900 text-sm">
                        {currencySymbol}
                        {current.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        Target: {currencySymbol}{target.toLocaleString()}
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-emerald-700 font-bold block text-right">
                      {percent}% Completed
                    </span>
                  </div>

                  {/* Contribute Action */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {currencySymbol}{(target - current > 0 ? target - current : 0).toLocaleString()} to goal
                    </span>
                    <button
                      onClick={() => {
                        setSelectedGoal(g)
                        setContribAmount('')
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Deposit</span>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ================= MODAL: ADD BUDGET ================= */}
      {isBudgetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Set Category Budget</h3>
              <button
                onClick={() => setIsBudgetModalOpen(false)}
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

            <form onSubmit={handleCreateBudget} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={budgetCategory}
                  onChange={(e) => setBudgetCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Monthly Limit Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Period
                </label>
                <select
                  value={budgetPeriod}
                  onChange={(e) => setBudgetPeriod(e.target.value as 'monthly' | 'weekly')}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBudgetModalOpen(false)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Set Budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: NEW SAVINGS GOAL ================= */}
      {isSavingsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Create Savings Goal</h3>
              <button
                onClick={() => setIsSavingsModalOpen(false)}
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

            <form onSubmit={handleCreateSavingsGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Goal Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Emergency Fund, Bagong Refrigerator"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="50,000"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Balance
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Date (Optional)
                </label>
                <input
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSavingsModalOpen(false)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: DEPOSIT / CONTRIBUTE ================= */}
      {selectedGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Deposit to {selectedGoal.name}
              </h3>
              <button
                onClick={() => setSelectedGoal(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleContribute} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deposit Amount ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  autoFocus
                  placeholder="e.g. 500"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  className="w-full px-3 py-2 text-base font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedGoal(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Depositing...' : 'Add Deposit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
