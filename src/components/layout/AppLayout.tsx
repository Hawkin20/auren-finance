import React, { useState } from 'react';
import {
  LayoutDashboard,
  Clock,
  CircleDollarSign,
  CalendarCheck,
  Receipt,
  Wallet,
  PiggyBank,
  Settings,
  Bell,
  Menu,
  X,
  Lock,
  ChevronRight
} from 'lucide-react';

interface NavItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  active: boolean;
}

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      { id: 'dashboard', name: 'Dashboard', icon: <LayoutDashboard size={18} />, active: true },
    ]
  },
  {
    title: "Work",
    items: [
      { id: 'attendance', name: 'Attendance', icon: <Clock size={18} />, active: false },
      { id: 'earnings', name: 'Earnings', icon: <CircleDollarSign size={18} />, active: false },
      { id: 'schedule', name: 'Work Schedule', icon: <CalendarCheck size={18} />, active: false },
    ]
  },
  {
    title: "Finance",
    items: [
      { id: 'transactions', name: 'Transactions', icon: <Receipt size={18} />, active: false },
      { id: 'wallets', name: 'Wallets & Accounts', icon: <Wallet size={18} />, active: false },
      { id: 'budget', name: 'Budget & Savings', icon: <PiggyBank size={18} />, active: false },
    ]
  },
  {
    title: "System",
    items: [
      { id: 'settings', name: 'Settings', icon: <Settings size={18} />, active: false },
      { id: 'security', name: 'Security Center', icon: <Lock size={18} />, active: false },
    ]
  }
];

export const AppLayout: React.FC<{ children: React.ReactNode; currentTab: string; onSelectTab: (id: string) => void }> = ({
  children,
  currentTab,
  onSelectTab
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-auren-bg flex flex-col md:flex-row">
      <header className="md:hidden bg-auren-surface border-b border-auren-border px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-auren-green-500 flex items-center justify-center text-white font-bold text-sm">
            A
          </div>
          <span className="font-semibold tracking-tight text-auren-charcoal">AUREN</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg text-auren-charcoal hover:bg-auren-subtle"
          aria-label="Toggle Navigation"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-auren-surface border-r border-auren-border flex flex-col transition-transform duration-200 md:static md:translate-x-0
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-0 hidden md:flex'}
      `}>
        <div className="p-5 border-b border-auren-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-auren-green-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              A
            </div>
            <div>
              <div className="font-semibold tracking-tight text-sm text-auren-charcoal">AUREN FINANCE</div>
              <div className="text-[10px] tracking-wider text-auren-muted font-medium">WORK. LIFE. IN BALANCE.</div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navSections.map((section) => (
            <div key={section.title}>
              <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-auren-muted uppercase">
                {section.title}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isSelected = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      disabled={!item.active}
                      onClick={() => {
                        if (item.active) {
                          onSelectTab(item.id);
                          setMobileMenuOpen(false);
                        }
                      }}
                      className={`
                        w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left
                        ${isSelected 
                          ? 'bg-auren-green-50 text-auren-green-700 font-semibold' 
                          : item.active 
                            ? 'text-auren-charcoal hover:bg-auren-subtle' 
                            : 'text-neutral-400 cursor-not-allowed opacity-60'}
                      `}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={isSelected ? 'text-auren-green-600' : 'text-neutral-400'}>
                          {item.icon}
                        </span>
                        <span>{item.name}</span>
                      </div>
                      {!item.active && (
                        <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-500">
                          Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-auren-border">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-auren-subtle transition-colors cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-auren-green-100 text-auren-green-700 flex items-center justify-center font-medium text-xs">
              M
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-auren-charcoal truncate">Mama's Workspace</div>
              <div className="text-[10px] text-auren-muted truncate">mama@auren.app</div>
            </div>
            <ChevronRight size={14} className="text-auren-muted" />
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <div className="hidden md:flex items-center justify-between h-14 px-8 border-b border-auren-border bg-auren-surface/80 backdrop-blur-sm sticky top-0 z-20">
          <div className="text-xs font-medium text-auren-muted">
            Workspace / <span className="text-auren-charcoal font-semibold capitalize">{currentTab}</span>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 text-auren-muted hover:text-auren-charcoal hover:bg-auren-subtle rounded-lg relative" aria-label="Notifications">
              <Bell size={18} />
              <span className="w-1.5 h-1.5 bg-auren-green-500 rounded-full absolute top-2 right-2"></span>
            </button>
            <div className="h-4 w-px bg-auren-border"></div>
            <span className="text-xs font-medium text-auren-muted">Phase 1: Shell Active</span>
          </div>
        </div>

        <div className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
