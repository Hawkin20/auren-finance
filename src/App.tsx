import { useState } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './components/auth/LoginPage';
import { StatCard, Card } from './components/ui/Card';
import { Button } from './components/ui/Button';
import { Wallet, ArrowUpRight, TrendingUp, ShieldCheck } from 'lucide-react';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <AppLayout currentTab={activeTab} onSelectTab={setActiveTab}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-auren-surface p-6 rounded-xl border border-auren-border">
          <div>
            <h1 className="text-xl font-semibold text-auren-charcoal">Welcome to AUREN Finance</h1>
            <p className="text-xs text-auren-muted mt-1">
              Phase 1 Design System & Shell is active. Work, earnings, and expenses modules are queued for Phase 2–11.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsAuthenticated(false)}>
              Sign Out
            </Button>
            <Button size="sm">
              <ShieldCheck size={16} /> Verified Shell
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Balance"
            value="₱ 142,500.00"
            subValue="Across 3 accounts"
            icon={<Wallet size={18} />}
            trend={{ value: "+12.4%", positive: true }}
          />
          <StatCard
            label="Monthly Earnings"
            value="₱ 45,000.00"
            subValue="Expected by 15th"
            icon={<ArrowUpRight size={18} />}
            trend={{ value: "+5.1%", positive: true }}
          />
          <StatCard
            label="Monthly Expenses"
            value="₱ 18,240.00"
            subValue="40.5% of budget"
            icon={<TrendingUp size={18} />}
            trend={{ value: "-2.3%", positive: false }}
          />
          <StatCard
            label="Savings Target"
            value="₱ 80,000.00"
            subValue="85% reached"
            icon={<Wallet size={18} />}
            trend={{ value: "+8.0%", positive: true }}
          />
        </div>

        <Card>
          <h3 className="text-sm font-semibold text-auren-charcoal mb-2">Phase 1 Complete — Ready for Data Integration</h3>
          <p className="text-xs text-auren-muted leading-relaxed">
            Naka-mount na ang responsive navigation shell, brand styling, at reusable component system. Nakakonekta na rin ang project natin sa live Supabase database at Netlify.
          </p>
        </Card>
      </div>
    </AppLayout>
  );
}
