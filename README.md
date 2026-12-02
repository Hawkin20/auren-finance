# AUREN Finance — *Work. Life. In Balance.*

<div align="center">
  <img src="./public/auren-app-icon.svg" alt="AUREN Finance Logo" width="110" />
  <h3>Personal Finance, OFW Multi-Currency Tracking, Work Calendar &amp; Savings Platform</h3>
  <p>
    <strong>Live App:</strong> <a href="https://auren-finance-jade.vercel.app/">https://auren-finance-jade.vercel.app/</a>
    &nbsp;&bull;&nbsp;
    <strong>Built with:</strong> React + TypeScript &bull; Tailwind CSS &bull; Supabase PostgreSQL (RLS) &bull; Recharts &bull; PWA
  </p>
</div>

---

## Overview

**AUREN Finance** is a privacy-first personal finance and work-life management platform designed to be **professional enough for full SaaS operations, yet simple enough for everyday family and OFW use**.

### Key Capabilities
- **Multi-Wallet Cash Flow:** Track Cash on Hand, Bank Accounts, GCash/Maya, and Savings Wallets with instant balance updates.
- **Quick Record Modal:** 3-second income/expense logging with quick-tap amount presets (`+50`, `+100`, `+500`, `+1000`) and category chips.
- **Live OFW Currency Exchange Graph:** Real-time and historical (`7D`, `30D`, `90D`) FX charts supporting `USD`, `PHP`, `SGD`, `SAR`, `AED`, `EUR`, `GBP`, `JPY`, and more—plus instant remittance conversion.
- **Calendar-First Work & Payroll Engine:** Interactive Month/Week/List work calendar, Daily/Hourly/Monthly compensation, overtime calculation, automatic salary FX conversion, and **Resign/Archive** job management.
- **Savings & Goals with Strict Date Rules:** Contribution calendar locking past dates, recording actual contributions today, scheduling future plans, tracking 25%/50%/75%/100% milestones, and supporting `Tracked` vs `Wallet-Linked` modes.
- **Branded Excel (`.xls`) & CSV Reports:** Styled multi-section financial & work statements with AUREN Forest Green (`#1B5E3F`) headers, summary KPIs, and totals.
- **Bilingual (`EN` / `FIL`) & Dark Mode:** Instant 1-tap English/Taglish switcher, Light/Dark/System themes, and 6 accent presets.
- **Admin Console & 14-Day Trial Engine:** Server-authoritative trial countdown, permanent access grants, deactivation paywall, and tamper-proof audit logs.

---

## Interactive Workflow Visualizers

> GitHub renders these Mermaid diagrams interactively—you can pan, zoom, and inspect each workflow.

### 1. Authentication, Trial Engine & Admin Control Flow

```mermaid
flowchart TD
    A["Visitor Opens AUREN Finance"] --> B{"Authenticated?"}
    B -- No --> C["AuthPage (Google OAuth / Email)"]
    C --> B
    B -- Yes --> D{"Onboarded?"}
    D -- No --> E["OnboardingPage (Choose Username & Currency)"]
    E --> F["Claim 14-Day Free Trial"]
    F --> G["AppLayout (Active Workspace)"]
    D -- Yes --> H{"Account Status Check"}
    H -- "active (Permanent)" --> G
    H -- "trial_active & time left" --> G
    H -- "expired / suspended / time up" --> I["Blurry Lock Screen (TrialExpiredPaywall)"]
    I --> J["Contact Admin via Facebook / Email"]
    J --> K["Admin Console (/admin)"]
    K -- "Make Permanent / +Days / Reset 14d" --> G
```

---

### 2. Work Calendar & Payroll Synchronization Workflow

```mermaid
flowchart LR
    A["Job & Pay Setup"] --> B["Select Currency (PHP, USD, SGD, SAR, AED...)"]
    B --> C["Pick Date on Work Calendar"]
    C --> D{"Date Type"}
    D -- "Past / Today" --> E["Log Status (Present, Absent, Rest, Leave, Holiday)"]
    D -- "Future" --> F["Plan Scheduled Shift"]
    E --> G["Calculate Regular + Overtime Pay"]
    G --> H["Live FX Conversion to Home Currency"]
    H --> I["Payroll Overview (Pay Period & Next Payday)"]
    I --> J["Confirm Salary Received"]
    J --> K["Atomic Income Transaction -> Wallet Balance Updated"]
```

---

### 3. Savings & Goals Date Validation & Wallet Transfer Flow

```mermaid
flowchart TD
    A["Select Date on Contribution Calendar"] --> B{"Server & Client Date Check"}
    B -- "Past Date (< Today)" --> C["Locked: View History Only"]
    B -- "Today (= Today)" --> D["Actual Contribution (RPC: record_savings_contribution)"]
    B -- "Future Date (> Today)" --> E["Scheduled Plan (Does Not Increase Actual Balance)"]
    D --> F{"Savings Mode?"}
    F -- "Tracked Only" --> G["Update Goal Total & Milestones (25% / 50% / 75% / 100%)"]
    F -- "Wallet-Linked" --> H["Deduct Source Wallet + Create Transaction"]
    H --> G
```

---

### 4. Global Cash Flow & Reporting Pipeline

```mermaid
sequenceDiagram
    participant U as User (Mobile / Desktop)
    participant UI as React + Vite PWA
    participant SB as Supabase PostgreSQL (RLS)
    participant FX as Live FX API (ER-API / Frankfurter)

    U->>UI: Record Income / Expense or View Dashboard
    UI->>SB: Insert Transaction & Update Wallet Balance
    SB-->>UI: Confirmed Row (RLS Enforced via auth.uid)
    UI->>FX: Fetch Live & Historical Exchange Rates
    FX-->>UI: Latest Rates & 7D/30D/90D Trend
    U->>UI: Click "Excel Report" or "CSV"
    UI-->>U: Download Styled AUREN_Report.xls / .csv
```

---

## Database Schema & Migrations

All schema changes are non-destructive and located in `supabase/migrations/`:

| Migration | Purpose |
| :--- | :--- |
| `001_initial_schema.sql` | Core tables (`profiles`, `wallets`, `transactions`, `budgets`, `savings_goals`, `bills`, `jobs`, `attendance_records`) + RLS |
| `002_auth_roles_and_status.sql` | Role-based access (`user` / `admin`), account status enforcement, `audit_logs` |
| `003_trial_engine.sql` | 14-day server-authoritative trial RPCs (`claim_user_trial`, `admin_extend_trial`, `admin_revoke_trial`) |
| `004_fix_admin_table_editor.sql` | Allows Supabase Table Editor / SQL Editor role updates without trigger blocks |
| `005_personalization_and_ui_settings.sql` | User `avatar_url`, `language`, `theme_mode`, `accent_color`, `font_size`, `dashboard_layout` |
| `006_bulletproof_admin_and_role_fix.sql` | Master admin auto-heal & `is_admin()` RPC hardening |
| `007_work_calendar_and_payroll.sql` | Extends `jobs` & `attendance_records`, adds `attendance_adjustment_history` & `payroll_records` |
| `008_savings_goals_and_contributions.sql` | Extends `savings_goals`, adds `savings_contributions`, `savings_goal_milestones`, `savings_goal_history`, and trusted RPCs |

---

## Project Structure

```text
auren-finance/
├── public/                     # PWA manifest, icons (192/512/1024), service worker
├── src/
│   ├── components/
│   │   ├── brand/              # Official AUREN SVG logo variants
│   │   ├── guards/             # ProtectedRoute, AdminRoute, PublicOnlyRoute
│   │   ├── layout/             # AppLayout, Sidebar, Navbar, BottomNav
│   │   └── ui/                 # QuickRecordModal, CurrencyExchangeWidget, LogoutModal, TrialExpiredPaywall
│   ├── context/                # AuthContext, ThemeContext, LanguageContext
│   ├── lib/                    # supabase.ts, fx.ts, exportReport.ts, utils.ts
│   ├── pages/                  # Dashboard, Wallets, Transactions, Budgets, Work, Savings, Calendar, Settings, Admin
│   └── types/                  # TypeScript interfaces
└── supabase/migrations/        # Sequential PostgreSQL + RLS migrations
```

---

## Local Development Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Hawkin20/auren-finance.git
   cd auren-finance
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your Supabase URL and Anon Key:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
4. **Run the development server:**
   ```bash
   npm run dev
   ```
5. **Build for production:**
   ```bash
   npm run build
   ```

---

## Credits

Crafted with care by **Vincent Paul Ecaldre**  
- **Email:** [vincentecaldre25@gmail.com](mailto:vincentecaldre25@gmail.com)  
- **Facebook:** [https://www.facebook.com/Ilove.tomboybaddie](https://www.facebook.com/Ilove.tomboybaddie)
