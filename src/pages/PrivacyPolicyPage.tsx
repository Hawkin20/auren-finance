import React from 'react'
import { ShieldCheck, ArrowLeft, Lock, Trash2, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'

export const PrivacyPolicyPage: React.FC = () => {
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
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Official Privacy & Compliance Policy</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Privacy Policy & Data Protection
          </h1>
          <p className="text-xs text-slate-500">
            Last updated: November 30, 2026 • Effective immediately
          </p>
        </div>

        {/* Core Principles */}
        <div className="space-y-6 text-xs text-slate-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600" />
              1. Our Zero-Knowledge & Data Ownership Commitment
            </h2>
            <p>
              At <strong>AUREN Finance</strong>, we believe personal financial management and life
              organization data belong solely to you. We do not sell, rent, monetize, or broker
              your personal or financial records to any third-party advertisers, financial institutions,
              or data brokers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              2. Information We Collect
            </h2>
            <p>When you register and use AUREN Finance, we may process:</p>
            <ul className="list-disc list-inside space-y-1 pl-2">
              <li>
                <strong>Account Information:</strong> Your name, email address, and username provided
                via email registration or third-party OAuth providers (Google, Facebook).
              </li>
              <li>
                <strong>Financial & Life Tracking Data:</strong> Wallet records, transactions, category
                budgets, bills, and work hour logs that you manually input into your private workspace.
              </li>
              <li>
                <strong>Technical Logs:</strong> Secure audit events (login timestamps, account status
                changes) stored in PostgreSQL with Row Level Security (RLS) to safeguard your account.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              3. Third-Party Authentication (Meta / Facebook & Google)
            </h2>
            <p>
              When signing in via Facebook or Google OAuth, we only request basic identity fields:
              your public name and verified email address. We do not request access to your friend
              lists, newsfeed, private messages, or any social media activities.
            </p>
          </section>

          {/* User Data Deletion Instructions - Dedicated Section with ID */}
          <section
            id="data-deletion"
            className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>Facebook User Data Deletion Instructions</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              In accordance with Meta Platform Rules and GDPR/CCPA data privacy regulations, you have
              the right to request the deletion of your personal data or revoke AUREN Finance&apos;s
              access to your Facebook profile at any time.
            </p>
            <div className="space-y-2 pt-1">
              <h3 className="font-bold text-slate-800 text-xs">
                Option A: Revoke Access via your Facebook Account
              </h3>
              <ol className="list-decimal list-inside space-y-1 text-slate-600 pl-2">
                <li>Log in to your Facebook profile and navigate to <strong>Settings & Privacy &gt; Settings</strong>.</li>
                <li>In the left sidebar, click on <strong>Apps and Websites</strong>.</li>
                <li>Locate <strong>AUREN Finance</strong> in the list of active apps.</li>
                <li>Click <strong>Remove</strong> to revoke all login permissions and disconnect your account.</li>
              </ol>
            </div>
            <div className="space-y-2 pt-2">
              <h3 className="font-bold text-slate-800 text-xs">
                Option B: Request Complete Account & Data Wipe
              </h3>
              <p className="text-slate-600">
                To delete all your financial records, wallets, transactions, and profile data from our
                database permanently, please email our security officer at:
              </p>
              <a
                href="mailto:vincentecaldre25@gmail.com?subject=AUREN%20Finance%20Data%20Deletion%20Request"
                className="inline-flex items-center gap-1.5 text-emerald-700 font-bold hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>vincentecaldre25@gmail.com</span>
              </a>
              <p className="text-[11px] text-slate-400">
                All requests are processed and confirmed within 48 hours.
              </p>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              4. Security Architecture
            </h2>
            <p>
              All data transmitted to AUREN Finance is encrypted in transit via SSL/TLS 1.3 and
              protected at rest using PostgreSQL Row-Level Security (RLS) hosted on Supabase enterprise
              cloud infrastructure. Each user's data is strictly isolated to their authenticated UUID.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <span>&copy; {new Date().getFullYear()} AUREN Finance. All rights reserved.</span>
          <div className="flex gap-4">
            <Link to="/terms" className="hover:text-slate-600">
              Terms of Service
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
export default PrivacyPolicyPage
