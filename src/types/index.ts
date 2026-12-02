export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'SGD' | 'JPY' | 'GBP'

export type UserRole = 'user' | 'admin'

export type ThemeMode = 'light' | 'dark' | 'system'

export type AccentColor = 'emerald' | 'ocean' | 'lavender' | 'rose' | 'amber' | 'slate'

export type AccountStatus =
  | 'onboarding_required'
  | 'trial_active'
  | 'active'
  | 'expired'
  | 'suspended'
  | 'pending_review'

export type LanguageCode = 'en' | 'fil'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  username: string
  avatar_url?: string | null
  preferred_currency: CurrencyCode
  secondary_currency: CurrencyCode
  language?: LanguageCode
  role: UserRole
  account_status: AccountStatus
  theme_mode?: ThemeMode
  accent_color?: AccentColor
  font_size?: 'small' | 'medium' | 'large'
  dashboard_layout?: Record<string, boolean>
  trial_started_at?: string | null
  trial_expires_at?: string | null
  trial_ends_at?: string | null
  onboarding_completed: boolean
  created_at: string
  updated_at?: string
}

export interface AuditLog {
  id: string
  actor_id?: string | null
  action: string
  target_id?: string | null
  metadata?: Record<string, unknown>
  created_at: string
}

export type WalletType = 'cash' | 'bank' | 'e_wallet' | 'savings' | 'other'

export interface Wallet {
  id: string
  user_id: string
  name: string
  type: WalletType
  balance: number
  currency: CurrencyCode
  is_archived?: boolean
  created_at?: string
}

export type TransactionType = 'income' | 'expense' | 'transfer'

export interface Transaction {
  id: string
  user_id: string
  wallet_id: string
  type: TransactionType
  amount: number
  currency: CurrencyCode
  category: string
  description?: string
  date: string
  to_wallet_id?: string // for transfers
  created_at?: string
}

export interface Budget {
  id: string
  user_id: string
  category: string
  amount_limit: number
  currency: CurrencyCode
  period: 'weekly' | 'monthly' | 'yearly'
  created_at?: string
}

export type SavingsGoalStatus = 'active' | 'paused' | 'completed' | 'aborted'
export type SavingsMode = 'tracked' | 'wallet_linked'

export interface SavingsGoal {
  id: string
  user_id: string
  name: string
  description?: string | null
  target_amount: number
  current_amount: number
  currency: CurrencyCode
  start_date?: string
  target_date?: string | null
  status?: SavingsGoalStatus
  savings_mode?: SavingsMode
  linked_wallet_id?: string | null
  is_completed?: boolean
  completed_at?: string | null
  cancelled_at?: string | null
  cancellation_reason?: string | null
  cancellation_notes?: string | null
  created_at?: string
  updated_at?: string
}

export interface SavingsContribution {
  id: string
  user_id: string
  goal_id: string
  amount: number
  currency: CurrencyCode
  contribution_date: string
  contribution_type: 'manual' | 'scheduled' | 'adjustment'
  status: 'scheduled' | 'completed' | 'cancelled' | 'reversed'
  note?: string | null
  wallet_transaction_id?: string | null
  created_at?: string
}

export interface SavingsGoalMilestone {
  id: string
  goal_id: string
  milestone_percentage: number
  reached_at?: string | null
}

export interface Bill {
  id: string
  user_id: string
  name: string
  amount: number
  currency: CurrencyCode
  due_date: string
  recurrence: 'weekly' | 'monthly' | 'yearly' | 'once'
  category: string
  is_paid: boolean
  created_at?: string
}

export type AttendanceStatus =
  | 'scheduled'
  | 'present'
  | 'absent'
  | 'rest_day'
  | 'leave'
  | 'holiday'
  | 'pending'

export type PayrollFrequency =
  | 'weekly'
  | 'biweekly'
  | 'semi_monthly'
  | 'monthly'
  | 'custom'

export interface Job {
  id: string
  user_id: string
  employer_name: string
  job_title: string
  pay_type: 'hourly' | 'daily' | 'monthly'
  rate: number
  currency: CurrencyCode
  employment_type?: string
  work_location?: string | null
  start_date?: string | null
  end_date?: string | null
  is_active?: boolean
  expected_hours_per_day?: number
  overtime_enabled?: boolean
  overtime_multiplier?: number
  payroll_frequency?: PayrollFrequency
  payout_days?: string
  allowances?: number
  deductions?: number
  created_at?: string
}

export interface AttendanceRecord {
  id: string
  user_id: string
  job_id?: string | null
  date: string
  status?: AttendanceStatus
  clock_in?: string | null
  clock_out?: string | null
  break_minutes: number
  regular_hours?: number
  overtime_hours?: number
  total_hours: number
  estimated_earnings: number
  compensation_snapshot?: {
    pay_type: 'hourly' | 'daily' | 'monthly'
    rate: number
    overtime_multiplier?: number
  } | null
  notes?: string | null
  created_at?: string
  updated_at?: string
}

export interface PayrollRecord {
  id: string
  user_id: string
  job_id: string
  period_start: string
  period_end: string
  payout_date: string
  worked_days: number
  regular_hours: number
  overtime_hours: number
  gross_earnings: number
  deductions: number
  net_earnings: number
  payment_status: 'estimated' | 'pending' | 'paid' | 'partially_paid' | 'adjusted'
  transaction_id?: string | null
  paid_at?: string | null
}
