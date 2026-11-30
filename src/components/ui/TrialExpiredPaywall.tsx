import React from 'react'
import {
  Lock,
  Mail,
  LogOut,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { AurenLogo } from '@/components/brand/AurenLogo'

interface TrialExpiredPaywallProps {
  reason?: 'expired' | 'suspended'
}

export const TrialExpiredPaywall: React.FC<TrialExpiredPaywallProps> = ({
  reason = 'expired',
}) => {
  const { user, profile, signOut } = useAuth()
  const { language } = useLanguage()

  const isEn = language === 'en'

  const facebookUrl = 'https://www.facebook.com/Ilove.tomboybaddie'
  const emailUrl = 'mailto:vincentecaldre25@gmail.com?subject=AUREN%20Finance%20Access%20Request'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Heavy Backdrop Blur for the locked app */}
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-all duration-300" />

      {/* Center Paywall Dialog Card */}
      <div className="relative bg-white rounded-3xl border border-slate-200/90 shadow-2xl max-w-lg w-full p-6 sm:p-9 z-10 space-y-6 text-center animate-in zoom-in-95 duration-200 my-8">
        {/* Brand Logo Header */}
        <div className="flex justify-center">
          <AurenLogo variant="full" size="md" />
        </div>

        {/* Status Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider">
          <Lock className="w-3.5 h-3.5 text-amber-600" />
          <span>
            {reason === 'suspended'
              ? (isEn ? 'Account Suspended' : 'Naka-suspend ang Account')
              : (isEn ? '14-Day Trial Expired' : 'Tapos na ang 14-Day Free Trial')}
          </span>
        </div>

        {/* Headline & Explanation */}
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            {reason === 'suspended'
              ? (isEn ? 'Access Temporarily Suspended' : 'Pansamantalang Naka-lock ang Iyong Access')
              : (isEn ? 'Your Free Trial Has Ended' : 'Ubos na ang Iyong Libreng Oras')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
            {isEn
              ? 'Thank you for tracking your finances with AUREN Finance! All your wallets, transactions, and work records are safely retained and waiting for you.'
              : 'Salamat sa paggamit ng AUREN Finance! Ligtas at buo pa rin ang lahat ng iyong wallets, transaksyon, at oras ng trabaho sa ating database.'}
          </p>
        </div>

        {/* Feature Highlights Intact Box */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 text-left space-y-2 text-xs text-emerald-900">
          <div className="flex items-center gap-1.5 font-bold text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{isEn ? 'Your Records Are 100% Intact' : 'Ligtas at Hindi Nabura ang Data Mo'}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-emerald-800/90 pt-1">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Multi-Wallet Balances</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Expense History & Logs</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Shift Attendance Hours</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Personalized Themes</span>
            </div>
          </div>
        </div>

        {/* Contact CTA Callout */}
        <div className="space-y-3 pt-1">
          <p className="text-xs font-semibold text-slate-700">
            {isEn
              ? 'To unlock Permanent Lifetime Access or discuss your account, please message me directly:'
              : 'Para ma-activate ang Permanent Lifetime Access o mapag-usapan ang iyong account, i-message mo ako:'}
          </p>

          {/* Primary Facebook Redirect Button */}
          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 px-5 rounded-2xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all shadow-md shadow-blue-500/20 group"
          >
            <svg className="w-5 h-5 fill-white shrink-0 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>{isEn ? 'Message Me on Facebook' : 'I-message Ako sa Facebook'}</span>
          </a>

          {/* Secondary Email Button */}
          <a
            href={emailUrl}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Mail className="w-4 h-4 text-slate-500" />
            <span>vincentecaldre25@gmail.com</span>
          </a>
        </div>

        {/* User Account Bar & Logout */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="text-left truncate max-w-[200px]">
            <span className="block font-bold text-slate-800 truncate">
              {profile?.full_name || user?.email}
            </span>
            <span className="text-[10px] text-slate-400 block truncate">
              {user?.email}
            </span>
          </div>

          <button
            onClick={() => signOut()}
            className="flex items-center gap-1.5 text-rose-600 hover:text-rose-700 font-semibold px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isEn ? 'Sign Out' : 'Mag-sign out'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
