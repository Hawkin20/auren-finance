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

interface SidebarProps {
  className?: string
}

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'Wallets', icon: Wallet, path: '/wallets' },
  { label: 'Transactions', icon: ArrowLeftRight, path: '/transactions' },
  { label: 'Budgets & Goals', icon: PieChart, path: '/budgets' },
  { label: 'Work & Shifts', icon: Clock, path: '/work' },
  { label: 'Calendar', icon: Calendar, path: '/calendar' },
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
        'w-64 border-r border-slate-200/80 bg-white flex flex-col justify-between py-6 px-4 select-none shrink-0',
        className
      )}
    >
      <div className="space-y-6">
        {/* Brand Header */}
        <Link to="/" className="flex items-center gap-3 px-2 group">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-700/20 group-hover:scale-105 transition-transform">
            <span className="text-xl tracking-tighter">A</span>
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold tracking-wider text-slate-900 text-sm">
              AUREN
            </span>
            <span className="text-[10px] tracking-widest text-emerald-700 font-semibold uppercase">
              Finance
            </span>
          </div>
        </Link>

        {/* Tagline */}
        <div className="px-2 py-1.5 bg-emerald-50/60 rounded-lg border border-emerald-100/80 text-[10px] text-emerald-800 font-medium tracking-wide">
          WORK. LIFE. IN BALANCE.
        </div>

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
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-emerald-700 text-white shadow-sm shadow-emerald-700/25'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                )}
              >
                <Icon className={cn('w-4 h-4', isActive ? 'text-white' : 'text-slate-500')} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Footer Info / Badge */}
      <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 px-2 flex items-center justify-between">
        <span>AUREN v1.0 MVP</span>
        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Active
        </span>
      </div>
    </aside>
  )
}
