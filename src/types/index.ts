export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'SGD' | 'JPY' | 'GBP'

export type UserRole = 'user' | 'admin'

export type AccountStatus =
  | 'onboarding_required'
  | 'trial_active'
  | 'active'
  | 'expired'
  | 'suspended'
  | 'pending_review'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  username: string
  preferred_currency: CurrencyCode
  secondary_currency: CurrencyCode
  role: UserRole
  account_status: AccountStatus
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
