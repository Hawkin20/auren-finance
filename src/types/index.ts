export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'SGD' | 'JPY' | 'GBP'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  username: string
  preferred_currency: CurrencyCode
  secondary_currency: CurrencyCode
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
