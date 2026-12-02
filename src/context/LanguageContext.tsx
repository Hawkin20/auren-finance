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
  // Page Headers
  walletsTitle: string
  walletsSub: string
  moneyFlowTitle: string
  moneyFlowSub: string
  budgetsTitle: string
  budgetsSub: string
  workTitle: string
  workSub: string
  savingsTitle: string
  savingsSub: string
  settingsTitle: string
  settingsSub: string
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
    walletsTitle: 'My Wallets',
    walletsSub: 'Manage your Cash, Bank, GCash, and Savings accounts.',
    moneyFlowTitle: 'Money Flow',
    moneyFlowSub: 'Real-time record of all money in and money out across all your wallets.',
    budgetsTitle: 'Spending Limits',
    budgetsSub: 'Set monthly limits per category to avoid overspending.',
    workTitle: 'Work Calendar',
    workSub: 'Plan workdays, record attendance, and track your pay.',
    savingsTitle: 'Savings & Goals',
    savingsSub: 'Plan, contribute, and track your financial goals.',
    settingsTitle: 'Settings & Personalization',
    settingsSub: 'Customize themes, colors, regional currencies, notifications, and security.',
  },
  fil: {
    greetingMorning: 'Magandang umaga',
    greetingAfternoon: 'Magandang hapon',
    greetingEvening: 'Magandang gabi',
    dashboardTagline: 'Simple at madaling tracker ng pera, ipon, at trabaho.',
    myBalance: 'Total Balance',
    acrossWallets: 'Sa {count} wallet (Cash, GCash, Bank)',
    moneyIn: 'Pumasok na Pera',
    moneyInDesc: 'Natanggap ngayong buwan',
    moneyOut: 'Lumabas / Gastos',
    moneyOutDesc: 'Nagastos ngayong buwan',
    savingsAndWork: 'Ipon & Trabaho',
    workDesc: '{hours} oras • {expectedPay} kita',
    recordIncomeBtn: '+ Mag-add ng Pera',
    recordIncomeSub: 'Sahod, benta, o padala',
    recordExpenseBtn: '- Maglista ng Gastos',
    recordExpenseSub: 'Grocery, bills, pamasahe',
    workTimerBtn: 'Oras ng Trabaho',
    workTimerSub: 'Track ng pasok at kita',
    recentActivity: 'Mga Huling Transaction',
    recentActivitySub: 'Latest na pumasok at gastos',
    viewAll: 'Tingnan lahat',
    myWallets: 'Mga Wallet Ko',
    manage: 'I-manage',
    spendingLimits: 'Budget Limits',
    cashFlowTitle: 'Pumasok vs Gastos',
    expenseCategoryTitle: 'Saan Napunta ang Gastos?',
    thisMonth: 'Ngayong Buwan',
    allTime: 'Lahat',
    noActivity: 'Wala pang nakalistang transaction',
    recordFirstTx: 'Maglista ng Una',
    noWallets: 'Wala ka pang wallet',
    addFirstWallet: 'Gumawa ng Wallet',
    noBudgets: 'Mag-set ng budget limit para kontrolado ang gastos.',
    setSpendingLimit: 'Mag-set ng Budget',
    walletsTitle: 'Mga Wallet Ko',
    walletsSub: 'I-manage ang iyong Cash, Bank, GCash, at Maya.',
    moneyFlowTitle: 'Pera & Gastos',
    moneyFlowSub: 'Listahan ng lahat ng pumasok at gastos sa mga wallet mo.',
    budgetsTitle: 'Budget Limits',
    budgetsSub: 'Mag-set ng monthly limit per category para iwas over-budget.',
    workTitle: 'Work Calendar',
    workSub: 'Mag-plan ng pasok, mag-record ng attendance, at tingnan ang sahod.',
    savingsTitle: 'Ipon & Goals',
    savingsSub: 'Mag-ipon, mag-schedule ng hulog, at i-track ang goals mo.',
    settingsTitle: 'Settings & Personalization',
    settingsSub: 'I-customize ang theme, kulay, currency, language, at profile.',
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
