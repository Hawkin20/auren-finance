import React from 'react'
import { Shield, ArrowLeft, CheckCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

export const TermsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200/80 shadow-xs">
        {/* Navigation header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to AUREN Finance</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-xs">
              A
            </div>
            <span className="text-xs font-extrabold tracking-wider text-slate-900 uppercase">
              AUREN Finance
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-bold">
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            <span>User Agreement & Terms</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Terms of Service
          </h1>
          <p className="text-xs text-slate-500">
            Last updated: November 30, 2026 • WORK. LIFE. IN BALANCE.
          </p>
        </div>

        {/* Content */}
        <div className="space-y-6 text-xs text-slate-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              1. Acceptance of Terms
            </h2>
            <p>
              By creating an account or accessing the AUREN Finance platform, you agree to comply with
              and be bound by these Terms of Service. If you do not agree to these terms, please refrain
              from using the service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              2. 14-Day Free Trial Policy
            </h2>
            <p>
              New registered accounts are eligible for an authoritative 14-day full-access free trial.
              The trial countdown is server-managed and begins when claimed during onboarding. No credit
              card is required to claim the trial. Upon trial expiration, accounts transition to
              read-only or expired status, but all user financial data remains intact and recoverable.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              3. User Responsibilities & Financial Accuracy
            </h2>
            <p>
              AUREN Finance provides personal finance calculation tools, budgeting assistance, and
              working hour trackers. Users are responsible for ensuring the accuracy of manually entered
              transactions, rates, and records. The application is an organizational aid and does not
              constitute formal tax, legal, or investment advice.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              4. Termination & Account Deletion
            </h2>
            <p>
              You may terminate your account at any time. We reserve the right to suspend accounts
              that violate security standards, attempt unauthorized privilege escalation, or breach
              our acceptable use policies.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <span>&copy; {new Date().getFullYear()} AUREN Finance. All rights reserved.</span>
          <div className="flex gap-4">
            <Link to="/privacy" className="hover:text-slate-600">
              Privacy Policy
            </Link>
            <Link to="/login" className="hover:text-slate-600">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
export default TermsPage
