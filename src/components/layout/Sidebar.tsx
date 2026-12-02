import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  PieChart,
  Calendar,
  Clock,
  Settings,
  ShieldCheck,
  LogOut,
  PiggyBank,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { AurenLogo } from '@/components/brand/AurenLogo'

interface SidebarProps {
  className?: string
}

export const Sidebar: React.FC<SidebarProps> = ({ className }) => {
  const location = useLocation()
  const { user, profile, isAdmin, openLogoutModal } = useAuth()
  const { language } = useLanguage()
  const isEn = language === 'en'

  const navItems = [
    { label: isEn ? 'Dashboard' : 'Tahanan', icon: LayoutDashboard, path: '/' },
    { label: isEn ? 'My Wallets' : 'Mga Pitaka', icon: Wallet, path: '/wallets' },
    { label: isEn ? 'Money Flow' : 'Daloy ng Pera', icon: ArrowLeftRight, path: '/transactions' },
    { label: isEn ? 'Spending Limits' : 'Limitasyon sa Gastos', icon: PieChart, path: '/budgets' },
    { label: isEn ? 'Work Calendar' : 'Kalendaryo ng Trabaho', icon: Clock, path: '/work' },
    { label: isEn ? 'Savings & Goals' : 'Ipon at Layunin', icon: PiggyBank, path: '/savings' },
    { label: isEn ? 'Bills & Calendar' : 'Mga Bayarin', icon: Calendar, path: '/calendar' },
    { label: isEn ? 'Settings' : 'Mga Setting', icon: Settings, path: '/settings' },
  ]

  const avatar =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture

  const allNavItems = isAdmin
    ? [...navItems, { label: 'Admin Console', icon: ShieldCheck, path: '/admin' }]
    : navItems

  return (
    <aside
      className={cn(
        'w-64 border-r border-theme bg-theme-card flex flex-col justify-between py-6 px-4 select-none shrink-0',
        className
      )}
    >
      <div className="space-y-6">
        {/* Brand Header */}
        <Link to="/" className="flex items-center px-1.5 py-1 group hover:opacity-95 transition-opacity">
          <AurenLogo variant="horizontal" size="sm" />
        </Link>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {allNavItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150',
                  isActive
                    ? 'bg-primary-accent text-white shadow-primary-accent'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                )}
              >
                <Icon className={cn('w-4 h-4', isActive ? 'text-white' : 'text-slate-400')} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Footer User Profile & Logout */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        {user && (
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/60">
            <Link to="/settings" className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity flex-1">
              {avatar ? (
                <img
                  src={avatar}
                  alt={profile?.full_name || 'User'}
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary-accent text-white font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                  {profile?.full_name ? profile.full_name[0] : user.email ? user.email[0] : 'U'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-xs font-bold text-slate-800 block truncate leading-tight">
                  {profile?.full_name || user.email?.split('@')[0]}
                </span>
                <span className="text-[10px] text-slate-400 block truncate leading-tight">
                  {profile?.username ? `@${profile.username}` : 'Member'}
                </span>
              </div>
            </Link>

            <button
              onClick={openLogoutModal}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 ml-1"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="text-[11px] text-slate-400 px-2 flex items-center justify-between">
          <span>AUREN SaaS</span>
          <span className="inline-flex items-center gap-1 text-primary-accent font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        </div>

        {/* Creator Credits */}
        <div className="pt-2 border-t border-slate-100 text-center px-1 space-y-0.5">
          <span className="text-[10px] text-slate-400 block leading-tight">
            Created by
          </span>
          <a
            href="https://www.facebook.com/Ilove.tomboybaddie"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-bold text-slate-700 hover:text-primary-accent transition-colors block truncate"
            title="Vincent Paul Ecaldre Facebook Profile"
          >
            Vincent Paul Ecaldre
          </a>
          <div className="flex items-center justify-center gap-2 text-[9px] text-slate-400">
            <a
              href="https://www.facebook.com/Ilove.tomboybaddie"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-accent hover:underline font-semibold"
            >
              Facebook
            </a>
            <span>•</span>
            <a
              href="mailto:vincentecaldre25@gmail.com"
              className="hover:text-slate-600"
            >
              Email
            </a>
          </div>
        </div>
      </div>
    </aside>
  )
}
