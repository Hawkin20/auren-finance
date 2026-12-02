import React, { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import {
  User,
  Palette,
  Globe,
  Bell,
  Shield,
  Check,
  Moon,
  Sun,
  Laptop,
  Download,
  Mail,
  Trash2,
  LogOut,
} from 'lucide-react'
import type { AccentColor, CurrencyCode } from '@/types'

const ACCENT_PRESETS: {
  id: AccentColor
  name: string
  color: string
  bgLight: string
  desc: string
}[] = [
  {
    id: 'emerald',
    name: 'Forest Green (Official)',
    color: '#1B5E3F',
    bgLight: '#f0f9f4',
    desc: 'Trust & Prosperity • Official Brand Mark',
  },
  {
    id: 'ocean',
    name: 'Ocean Blue',
    color: '#0284c7',
    bgLight: '#f0f9ff',
    desc: 'Serene & clear precision',
  },
  {
    id: 'lavender',
    name: 'Royal Lavender',
    color: '#7c3aed',
    bgLight: '#f5f3ff',
    desc: 'Creative & balanced harmony',
  },
  {
    id: 'rose',
    name: 'Rose Pink',
    color: '#e11d48',
    bgLight: '#fff1f2',
    desc: 'Vibrant & energetic touch',
  },
  {
    id: 'amber',
    name: 'Champagne Gold (Official)',
    color: '#D4AF7C',
    bgLight: '#fdfbf7',
    desc: 'Success & Premium • Dynamic Growth Swoosh',
  },
  {
    id: 'slate',
    name: 'Slate Minimal',
    color: '#334155',
    bgLight: '#f1f5f9',
    desc: 'Executive modern neutral',
  },
]

export const SettingsPage: React.FC = () => {
  const { user, profile, refreshProfile, openLogoutModal } = useAuth()
  const { themeMode, accentColor, setThemeMode, setAccentColor } = useTheme()
  const { language, setLanguage, t } = useLanguage()

  const avatar =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture
  const authProvider = user?.app_metadata?.provider || 'email'

  const [activeTab, setActiveTab] = useState<'appearance' | 'profile' | 'regional' | 'notifications' | 'privacy'>('appearance')

  // Form states
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [username, setUsername] = useState(profile?.username || '')
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.preferred_currency || 'PHP')
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Notifications toggles
  const [notifTrial, setNotifTrial] = useState(true)
  const [notifBills, setNotifBills] = useState(true)
  const [notifBudgets, setNotifBudgets] = useState(true)

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setSaving(true)
    setSaveSuccess(false)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          username: username.trim().toLowerCase(),
          preferred_currency: currency,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      if (error) throw error
      await refreshProfile()
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      console.warn('Save profile error:', err)
    } finally {
      setSaving(false)
    }
  }

  // Export User Data as JSON
  const handleExportData = async () => {
    if (!user) return
    try {
      const [w, t, b, a] = await Promise.all([
        supabase.from('wallets').select('*').eq('user_id', user.id),
        supabase.from('transactions').select('*').eq('user_id', user.id),
        supabase.from('budgets').select('*').eq('user_id', user.id),
        supabase.from('attendance_records').select('*').eq('user_id', user.id),
      ])

      const backup = {
        exportDate: new Date().toISOString(),
        profile,
        wallets: w.data || [],
        transactions: t.data || [],
        budgets: b.data || [],
        attendance: a.data || [],
      }

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const aElem = document.createElement('a')
      aElem.href = url
      aElem.download = `auren_finance_backup_${new Date().toISOString().split('T')[0]}.json`
      aElem.click()
    } catch (err) {
      console.warn('Export error:', err)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#1B5E3F]/10 border border-[#1B5E3F]/20 flex items-center justify-center text-[#1B5E3F] shrink-0">
          <Palette className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            {t.settingsTitle}
          </h1>
          <p className="text-xs text-slate-500">
            {t.settingsSub}
          </p>
        </div>
      </div>

      {/* Responsive Tabs (Clean Grid on Mobile, Pill Bar on Desktop) */}
      <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 bg-slate-100/90 rounded-2xl text-[11px] sm:text-xs font-bold">
        <button
          onClick={() => setActiveTab('appearance')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2.5 rounded-xl transition-all ${
            activeTab === 'appearance'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-primary-accent shrink-0" />
          <span className="truncate">Theme</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2.5 rounded-xl transition-all ${
            activeTab === 'profile'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <User className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('regional')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2.5 rounded-xl transition-all ${
            activeTab === 'regional'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Region</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2.5 rounded-xl transition-all ${
            activeTab === 'notifications'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Bell className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Alerts</span>
        </button>

        <button
          onClick={() => setActiveTab('privacy')}
          className={`col-span-2 sm:col-span-1 flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2.5 rounded-xl transition-all ${
            activeTab === 'privacy'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Shield className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Privacy &amp; Data</span>
        </button>
      </div>

      {/* TAB 1: APPEARANCE & THEME (PHASE 5) */}
      {activeTab === 'appearance' && (
        <div className="space-y-6">
          {/* Theme Mode */}
          <div className="p-6 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Color Mode</h3>
              <p className="text-xs text-slate-500">
                Choose between clean daylight white, deep midnight dark, or follow your device settings.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setThemeMode('light')}
                className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                  themeMode === 'light'
                    ? 'border-primary-accent bg-primary-accent-light/30 shadow-xs ring-2 ring-primary-accent/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Sun className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-slate-900">Light Mode</div>
                    <div className="text-[10px] text-slate-400">Pure clean white</div>
                  </div>
                </div>
                {themeMode === 'light' && <Check className="w-4 h-4 text-primary-accent" />}
              </button>

              <button
                type="button"
                onClick={() => setThemeMode('dark')}
                className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                  themeMode === 'dark'
                    ? 'border-primary-accent bg-primary-accent-light/30 shadow-xs ring-2 ring-primary-accent/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-900 text-slate-100 flex items-center justify-center">
                    <Moon className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-slate-900">Dark Mode</div>
                    <div className="text-[10px] text-slate-400">Deep midnight</div>
                  </div>
                </div>
                {themeMode === 'dark' && <Check className="w-4 h-4 text-primary-accent" />}
              </button>

              <button
                type="button"
                onClick={() => setThemeMode('system')}
                className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                  themeMode === 'system'
                    ? 'border-primary-accent bg-primary-accent-light/30 shadow-xs ring-2 ring-primary-accent/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <Laptop className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-slate-900">System Default</div>
                    <div className="text-[10px] text-slate-400">Sync with OS</div>
                  </div>
                </div>
                {themeMode === 'system' && <Check className="w-4 h-4 text-primary-accent" />}
              </button>
            </div>
          </div>

          {/* Accent Color Presets */}
          <div className="p-6 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Accent Color Preset</h3>
              <p className="text-xs text-slate-500">
                Select from 6 crafted, accessible color palettes. Changes apply live and persist to your database.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ACCENT_PRESETS.map((preset) => {
                const isSelected = accentColor === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAccentColor(preset.id)}
                    className={`p-3.5 rounded-xl border flex items-center justify-between transition-all text-left ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50 shadow-xs ring-2 ring-slate-900/10'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center shadow-xs shrink-0"
                        style={{ backgroundColor: preset.color }}
                      >
                        {isSelected && <Check className="w-4 h-4 text-white" />}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{preset.name}</div>
                        <div className="text-[10px] text-slate-400">{preset.desc}</div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROFILE */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="p-6 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            {avatar ? (
              <img
                src={avatar}
                alt="Profile"
                className="w-16 h-16 rounded-full object-cover border-2 border-primary-accent shadow-sm"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-primary-accent text-white flex items-center justify-center font-extrabold text-xl uppercase shadow-xs">
                {fullName ? fullName[0] : 'U'}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900">{fullName || 'Your Account'}</h3>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full capitalize">
                  {authProvider}
                </span>
              </div>
              <p className="text-xs text-slate-400">{user?.email}</p>
              <p className="text-[11px] text-primary-accent font-medium mt-0.5">
                {avatar ? `Connected via ${authProvider}` : 'Email sign-in profile'}
              </p>
            </div>
          </div>

          {saveSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Preferences saved successfully to your database!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Vincent Paul Ecaldre"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                AUREN Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={openLogoutModal}
              className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out of AUREN</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-primary-accent disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: REGIONAL & LANGUAGE */}
      {activeTab === 'regional' && (
        <div className="p-6 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-6">
          {/* Language Selector */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Platform Language (Wika)</h3>
            <p className="text-xs text-slate-500">
              Select your default display language. You can also toggle this anytime with the &quot;EN / FIL&quot; button in the top navigation bar.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md pt-1">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                  language === 'en'
                    ? 'border-primary-accent bg-primary-accent-light/40 ring-2 ring-primary-accent/20 font-bold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 font-medium'
                }`}
              >
                <div className="text-left">
                  <div className="text-xs text-slate-900 font-bold">English (Default)</div>
                  <div className="text-[10px] text-slate-400">Clear SaaS terminology</div>
                </div>
                {language === 'en' && <Check className="w-4 h-4 text-primary-accent" />}
              </button>

              <button
                type="button"
                onClick={() => setLanguage('fil')}
                className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                  language === 'fil'
                    ? 'border-primary-accent bg-primary-accent-light/40 ring-2 ring-primary-accent/20 font-bold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 font-medium'
                }`}
              >
                <div className="text-left">
                  <div className="text-xs text-slate-900 font-bold">Filipino / Tagalog</div>
                  <div className="text-[10px] text-slate-400">Natural & friendly terms</div>
                </div>
                {language === 'fil' && <Check className="w-4 h-4 text-primary-accent" />}
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Regional Currency</h3>
            <p className="text-xs text-slate-500">
              Wallets and overview dashboards default to this currency symbol.
            </p>

            <div className="max-w-md">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              >
                <option value="PHP">Philippine Peso (₱ PHP)</option>
                <option value="USD">US Dollar ($ USD)</option>
                <option value="EUR">Euro (€ EUR)</option>
                <option value="SGD">Singapore Dollar (S$ SGD)</option>
                <option value="JPY">Japanese Yen (¥ JPY)</option>
                <option value="GBP">British Pound (£ GBP)</option>
              </select>
            </div>

            <button
              onClick={handleSaveProfile}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-xs"
            >
              {saving ? 'Updating...' : 'Update Currency'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="p-6 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Notification Preferences</h3>
            <p className="text-xs text-slate-500">Configure reminder thresholds and alerts.</p>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-800">14-Day Free Trial Reminder</div>
                <div className="text-[11px] text-slate-400">Notice when your trial is within 3 days of expiring</div>
              </div>
              <input
                type="checkbox"
                checked={notifTrial}
                onChange={(e) => setNotifTrial(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-800">Upcoming Bill Due Dates</div>
                <div className="text-[11px] text-slate-400">Notice 48 hours before an electricity or water bill is due</div>
              </div>
              <input
                type="checkbox"
                checked={notifBills}
                onChange={(e) => setNotifBills(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-800">Budget Limit Warning</div>
                <div className="text-[11px] text-slate-400">Alert when a spending category reaches 85% of limit</div>
              </div>
              <input
                type="checkbox"
                checked={notifBudgets}
                onChange={(e) => setNotifBudgets(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </label>
          </div>
        </div>
      )}

      {/* TAB 5: PRIVACY & DATA EXPORT */}
      {activeTab === 'privacy' && (
        <div className="space-y-4">
          {/* Data Export */}
          <div className="p-6 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <Download className="w-4 h-4 text-primary-accent" />
              <h3 className="text-sm font-bold text-slate-900">Export Financial Records</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Download a complete JSON export of all your wallets, transactions, category budgets, and attendance logs.
            </p>
            <button
              onClick={handleExportData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Full Backup (JSON)</span>
            </button>
          </div>

          {/* User Data Deletion Instructions */}
          <div className="p-6 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-rose-600">
              <Trash2 className="w-4 h-4" />
              <h3 className="text-sm font-bold text-slate-900">Data Deletion & Revocation</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              In accordance with Meta / Facebook Platform Terms and GDPR data regulations, you may request full data deletion or revoke login authorization anytime.
            </p>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div>To permanently delete your records, contact our privacy officer:</div>
              <a
                href="mailto:vincentecaldre25@gmail.com?subject=AUREN%20Data%20Deletion"
                className="inline-flex items-center gap-1 font-bold text-primary-accent hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>vincentecaldre25@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
