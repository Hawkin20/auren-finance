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
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { AurenLogo } from '@/components/brand/AurenLogo'

interface SidebarProps {
  className?: string
}

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'My Wallets', icon: Wallet, path: '/wallets' },
  { label: 'Money Flow', icon: ArrowLeftRight, path: '/transactions' },
  { label: 'Spending Limits', icon: PieChart, path: '/budgets' },
  { label: 'My Work Hours', icon: Clock, path: '/work' },
  { label: 'Bills & Calendar', icon: Calendar, path: '/calendar' },
  { label: 'Settings', icon: Settings, path: '/settings' },
]

export const Sidebar: React.FC<SidebarProps> = ({ className }) => {
  const location = useLocation()
  const { isAdmin } = useAuth()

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

      {/* Footer Info / Badge */}
      <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 px-2 flex items-center justify-between">
        <span>AUREN SaaS</span>
        <span className="inline-flex items-center gap-1 text-primary-accent font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live
        </span>
      </div>
    </aside>
  )
}
