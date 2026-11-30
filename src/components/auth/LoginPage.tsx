import React, { useState } from 'react';
import { Button } from '../ui/Button';

export const LoginPage: React.FC<{ onLoginSuccess: () => void }> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess();
    }, 500);
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-auren-bg">
      <div className="lg:w-1/2 bg-auren-green-700 text-white p-8 md:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-auren-green-600/30 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-10 -left-20 w-80 h-80 rounded-full bg-auren-green-500/20 blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white text-auren-green-700 flex items-center justify-center font-bold text-base shadow-sm">
            A
          </div>
          <div>
            <h1 className="font-semibold tracking-tight text-lg text-white">AUREN</h1>
            <p className="text-[10px] tracking-widest text-auren-green-100 uppercase">Work. Life. In Balance.</p>
          </div>
        </div>

        <div className="my-10 relative z-10 max-w-md">
          <div className="mb-6 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <svg viewBox="0 0 400 240" className="w-full h-auto text-auren-green-100 opacity-90" fill="none">
              <path d="M40 180 C 100 100, 160 220, 220 140 C 280 60, 340 150, 380 90" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <circle cx="220" cy="140" r="8" fill="#FFFFFF" />
              <circle cx="380" cy="90" r="6" fill="#DCEBE1" />
              <path d="M40 200 C 120 160, 200 210, 300 170 C 350 150, 380 160, 400 140" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.4" />
            </svg>
            <div className="mt-4 flex justify-between text-xs text-auren-green-100/70 border-t border-white/10 pt-3">
              <span>Earnings Clarity</span>
              <span>Mindful Balance</span>
            </div>
          </div>
          <h2 className="text-2xl md:text-3xl font-medium tracking-tight text-white mb-2">
            Harmonize livelihood and finances.
          </h2>
          <p className="text-sm text-auren-green-100/80 leading-relaxed">
            Attendance logging, earnings calculation, and daily expense tracking crafted for clarity and peace of mind.
          </p>
        </div>

        <div className="relative z-10 text-xs text-auren-green-100/60">
          © {new Date().getFullYear()} AUREN Finance. Phase 1 Foundation.
        </div>
      </div>

      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-semibold text-auren-charcoal tracking-tight">Sign in to your account</h2>
            <p className="text-xs text-auren-muted mt-1">
              Enter credentials or continue to view your workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-auren-charcoal mb-1.5">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mama@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-auren-border bg-white text-sm text-auren-charcoal placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-auren-green-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-auren-charcoal">Password</label>
                <a href="#forgot" className="text-xs text-auren-green-600 hover:text-auren-green-700">Forgot password?</a>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-auren-border bg-white text-sm text-auren-charcoal placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-auren-green-500 focus:border-transparent transition-all"
              />
            </div>

            <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
              Sign In
            </Button>
          </form>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-auren-border"></div>
            <span className="flex-shrink mx-4 text-[11px] uppercase tracking-wider text-auren-muted">Or continue with</span>
            <div className="flex-grow border-t border-auren-border"></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="sm" type="button" onClick={onLoginSuccess}>
              Google
            </Button>
            <Button variant="outline" size="sm" type="button" onClick={onLoginSuccess}>
              Facebook
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
