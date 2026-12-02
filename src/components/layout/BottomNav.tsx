import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Wallet, Plus, Clock, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/context/LanguageContext'

interface BottomNavProps {
  onQuickRecord: () => void
}

export const BottomNav: React.FC<BottomNavProps> = ({ onQuickRecord }) => {
  const location = useLocation()
  const { language } = useLanguage()
  const isEn = language === 'en'

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-theme-card/95 backdrop-blur-md border-t border-theme px-3 py-2 flex items-center justify-around safe-area-bottom shadow-lg">
      {/* 1. Dashboard */}
      <Link
        to="/"
        className={cn(
          'flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-colors',
          location.pathname === '/'
            ? 'text-primary-accent font-bold'
            : 'text-slate-400 hover:text-slate-600'
        )}
      >
        <LayoutDashboard className="w-5 h-5" />
        <span className="text-[10px]">{isEn ? 'Home' : 'Tahanan'}</span>
      </Link>

      {/* 2. Wallets */}
      <Link
        to="/wallets"
        className={cn(
          'flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-colors',
          location.pathname === '/wallets'
            ? 'text-primary-accent font-bold'
            : 'text-slate-400 hover:text-slate-600'
        )}
      >
        <Wallet className="w-5 h-5" />
        <span className="text-[10px]">{isEn ? 'Wallets' : 'Pitaka'}</span>
      </Link>

      {/* 3. Floating Quick Add Button (Center Hero) */}
      <button
        onClick={onQuickRecord}
        className="flex flex-col items-center -mt-5 focus:outline-none group"
        aria-label="Quick Record Transaction"
      >
        <div className="w-12 h-12 rounded-full bg-primary-accent text-white flex items-center justify-center shadow-primary-accent group-hover:scale-105 active:scale-95 transition-transform">
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </div>
        <span className="text-[9px] font-bold text-primary-accent mt-0.5">{isEn ? 'Record' : 'Ilista'}</span>
      </button>

      {/* 4. Work Tracker */}
      <Link
        to="/work"
        className={cn(
          'flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-colors',
          location.pathname === '/work'
            ? 'text-primary-accent font-bold'
            : 'text-slate-400 hover:text-slate-600'
        )}
      >
        <Clock className="w-5 h-5" />
        <span className="text-[10px]">{isEn ? 'Work' : 'Trabaho'}</span>
      </Link>

      {/* 5. Settings */}
      <Link
        to="/settings"
        className={cn(
          'flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-colors',
          location.pathname === '/settings'
            ? 'text-primary-accent font-bold'
            : 'text-slate-400 hover:text-slate-600'
        )}
      >
        <Settings className="w-5 h-5" />
        <span className="text-[10px]">{isEn ? 'Settings' : 'Setting'}</span>
      </Link>
    </div>
  )
}
