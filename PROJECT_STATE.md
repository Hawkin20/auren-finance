# AUREN FINANCE — PROJECT STATE & DEVELOPER HANDOVER

**Brand Identity:** AUREN FINANCE ("WORK. LIFE. IN BALANCE.")  
**Live URL:** [https://auren-finance-jade.vercel.app/](https://auren-finance-jade.vercel.app/)  
**GitHub Repository:** [https://github.com/Hawkin20/auren-finance](https://github.com/Hawkin20/auren-finance)  
**Supabase Instance:** `https://ztontdqvzndvnlqsnuli.supabase.co`  
**Latest Commit:** Clean on `main` branch.

---

## 1. COMPLETED WORK & CORE ARCHITECTURE

### Official Brand Identity & Design Tokens
- **Logo Mark (`src/components/brand/AurenLogo.tsx`):**
  - Geometric Stylized "A" in Forest Green (`#1B5E3F`).
  - 3 Rising Financial Growth Bars in Champagne Gold gradient (`#D4AF7C`).
  - Dynamic Balance Arc / Swoosh in Champagne Gold.
  - Wordmark `AUREN` + `— FINANCE —` + Tagline `WORK. LIFE. IN BALANCE.`
  - Variants: `'full'`, `'horizontal'`, `'mark'`, `'icon'`.
- **Favicon & Web App Icons (`public/`):**
  - `favicon.svg`: Vector icon for browser tabs.
  - `auren-app-icon.svg`: 1024x1024 vector tile with 3D depth and subtle golden border glow.
  - `pwa-192x192.png` & `pwa-512x512.png`: Raster icons for PWA & Android stores.
  - `apple-touch-icon.png`: 180x180 for iOS Safari.
  - `screenshot-desktop.png` & `screenshot-mobile.png`: Showcase screenshots for PWA store compatibility.

### Mobile & PWA Installation (Zero-APK Friction)
- `public/manifest.json`: Web App Manifest with `standalone` display mode, `#1B5E3F` theme color, `#0E3322` background, and icons.
- `public/sw.js`: Offline-first Service Worker with selective cache bypass for Supabase endpoints.
- Installs directly to Home Screen via Chrome / Safari on any Android / iOS device.

### Internationalization (English Default + Filipino)
- `src/context/LanguageContext.tsx`:
  - English is the system default.
  - 1-tap `EN / FIL` switcher in the top Navbar.
  - Full dictionary in `SettingsPage`, `DashboardPage`, `QuickRecordModal`, and `LogoutModal`.

### User Authentication & OAuth Profiles
- `src/context/AuthContext.tsx`:
  - Automatically captures and syncs Google / Facebook OAuth avatar (`user.user_metadata.avatar_url` or `picture`) into `profiles.avatar_url`.
  - Responsive **Logout Confirmation Modal (`src/components/ui/LogoutModal.tsx`)**: Prompts user with account identity card and dual-language warning before terminating session.

### Personalization & Appearance
- `src/context/ThemeContext.tsx`: Dark/Light/System theme with 6 accent color presets (Forest Green Official, Ocean Blue, Lavender, Rose, Champagne Gold Official, Slate Minimal).
- **Developer Credits & Footer:**
  - `src/components/layout/AppLayout.tsx`: Universal footer "Crafted with care by Vincent Paul Ecaldre • vincentecaldre25@gmail.com".
  - `src/components/layout/Sidebar.tsx`: Creator card at bottom of desktop sidebar.
  - `src/pages/AuthPage.tsx`: Auth footer credits.

### Database Migrations (`supabase/migrations/`)
- `001_initial_schema.sql`: Core tables (`profiles`, `wallets`, `transactions`, `budgets`, `savings_goals`, `attendance_records`, `bills`, `jobs`, `audit_logs`).
- `002_auth_roles_and_status.sql`: Role enforcement (`admin` vs `user`), onboarding status.
- `003_trial_engine.sql`: 14-day server-authoritative trial expiry engine.
- `004_fix_admin_table_editor.sql`: Fixes P0001 security trigger when updating roles in Supabase Table Editor.
- `005_personalization_and_ui_settings.sql`: Adds `avatar_url`, `language`, `theme_mode`, `accent_color`, `font_size`, `dashboard_layout`, and `save_user_preferences` RPC.

---

## 2. CLIENT ROADMAP FOR TOMORROW (CLIENT: MAMA)

1. **Quick Expense Calculator Mode:**
   - Left Panel: "My Cash" (current balance).
   - Right Panel: Clean numeric pad / quick entry (e.g., type `30` for pamasahe/gulay -> instantly deducts from Cash and updates transaction list in real time).
2. **Exportable Reports:**
   - Clean, professional table export to CSV, Excel, and Word/Print format with AUREN branding and category totals.
3. **Client Feedback Revisions:**
   - Address any specific usability tweaks requested by Mama during the demo.
