import React, { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '@/lib/supabase'
import type { LanguageCode } from '@/types'

export interface Translations {
  greetingMorning: string
  greetingAfternoon: string
  greetingEvening: string
  dashboardTagline: string
  myBalance: string
  acrossWallets: string
  moneyIn: string
  moneyInDesc: string
  moneyOut: string
  moneyOutDesc: string
  savingsAndWork: string
  workDesc: string
  recordIncomeBtn: string
  recordIncomeSub: string
  recordExpenseBtn: string
  recordExpenseSub: string
  workTimerBtn: string
  workTimerSub: string
  recentActivity: string
  recentActivitySub: string
  viewAll: string
  myWallets: string
  manage: string
  spendingLimits: string
  cashFlowTitle: string
  expenseCategoryTitle: string
  thisMonth: string
  allTime: string
  noActivity: string
  recordFirstTx: string
  noWallets: string
  addFirstWallet: string
  noBudgets: string
  setSpendingLimit: string
}

const DICTIONARY: Record<LanguageCode, Translations> = {
  en: {
    greetingMorning: 'Good morning',
    greetingAfternoon: 'Good afternoon',
    greetingEvening: 'Good evening',
    dashboardTagline: 'Clean, effortless personal finance & time tracking in one place.',
    myBalance: 'My Balance',
    acrossWallets: 'Across {count} wallets (Cash, GCash, Bank)',
    moneyIn: 'Money In',
    moneyInDesc: 'Received this month',
    moneyOut: 'Money Out',
    moneyOutDesc: 'Spent this month',
    savingsAndWork: 'Savings & Work',
    workDesc: '{hours} hrs worked • {expectedPay} expected pay',
    recordIncomeBtn: '+ Record Income',
    recordIncomeSub: 'Salary, store sales, allowance',
    recordExpenseBtn: '- Record Expense',
    recordExpenseSub: 'Groceries, bills, transport',
    workTimerBtn: 'Work Hours (Timer)',
    workTimerSub: 'Clock in, break, expected pay',
    recentActivity: 'Recent Activity',
    recentActivitySub: 'Latest money in and money out',
    viewAll: 'View all',
    myWallets: 'My Wallets',
    manage: 'Manage',
    spendingLimits: 'Spending Limits',
    cashFlowTitle: 'Cash Flow: In vs Out',
    expenseCategoryTitle: 'Expenses by Category',
    thisMonth: 'This Month',
    allTime: 'All Time',
    noActivity: 'Your activity will appear here',
    recordFirstTx: 'Record Income or Expense',
    noWallets: 'Your money has no home yet',
    addFirstWallet: 'Create First Wallet',
    noBudgets: 'Set a spending limit to keep your finances organized.',
    setSpendingLimit: 'Set Spending Limit',
  },
  fil: {
    greetingMorning: 'Magandang umaga',
    greetingAfternoon: 'Magandang hapon',
    greetingEvening: 'Magandang gabi',
    dashboardTagline: 'Malinis at maayos na talaan ng pera at oras para sa pamilya.',
    myBalance: 'Lahat ng Pera (My Balance)',
    acrossWallets: 'Nasa {count} wallet (Cash, GCash, Bank)',
    moneyIn: 'Pumasok (Money In)',
    moneyInDesc: 'Pumasok ngayong buwan',
    moneyOut: 'Gastos (Money Out)',
    moneyOutDesc: 'Nagastos ngayong buwan',
    savingsAndWork: 'Ipon & Trabaho',
    workDesc: '{hours} oras • {expectedPay} expected pay',
    recordIncomeBtn: '+ Pumasok na Pera',
    recordIncomeSub: 'Sahod, benta, o padala',
    recordExpenseBtn: '- Magtala ng Gastos',
    recordExpenseSub: 'Pamalengke, bills, pamasahe',
    workTimerBtn: 'Oras ng Trabaho (Timer)',
    workTimerSub: 'Clock in, break, expected pay',
    recentActivity: 'Kamakailang Talaan',
    recentActivitySub: 'Pumasok at lumabas na pera',
    viewAll: 'Tingnan lahat',
    myWallets: 'Mga Wallet Ni Mama',
    manage: 'Ayusin',
    spendingLimits: 'Limitasyon sa Gastos',
    cashFlowTitle: 'Pumasok vs Lumabas na Pera',
    expenseCategoryTitle: 'Saan Napupunta ang Gastos?',
    thisMonth: 'Ngayong Buwan',
    allTime: 'Lahat ng Talaan',
    noActivity: 'Wala pang talaan ng pera',
    recordFirstTx: 'Magtala ng Gastos o Pera',
    noWallets: 'Wala pang nakatalang wallet',
    addFirstWallet: 'Magdagdag ng Wallet',
    noBudgets: 'Magtakda ng limitasyon para hindi magipit sa gastusin.',
    setSpendingLimit: 'Magtakda ng Budget',
  },
}

interface LanguageContextType {
  language: LanguageCode
  setLanguage: (lang: LanguageCode) => Promise<void>
  t: Translations
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: async () => {},
  t: DICTIONARY.en,
})

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, refreshProfile } = useAuth()

  // Default is English ('en')
  const [language, setLocalLanguage] = useState<LanguageCode>(() => {
    return (localStorage.getItem('auren_language') as LanguageCode) || 'en'
  })

  useEffect(() => {
    if (profile?.language && profile.language !== language) {
      setLocalLanguage(profile.language)
      localStorage.setItem('auren_language', profile.language)
    }
  }, [profile?.language])

  const setLanguage = async (lang: LanguageCode) => {
    setLocalLanguage(lang)
    localStorage.setItem('auren_language', lang)

    if (user) {
      try {
        await supabase
          .from('profiles')
          .update({ language: lang, updated_at: new Date().toISOString() })
          .eq('id', user.id)
        refreshProfile()
      } catch (err) {
        console.warn('Failed to save language preference:', err)
      }
    }
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: DICTIONARY[language] || DICTIONARY.en,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => useContext(LanguageContext)
