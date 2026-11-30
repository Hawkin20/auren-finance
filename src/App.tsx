import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './context/LanguageContext'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardPage } from './pages/DashboardPage'
import { WalletsPage } from './pages/WalletsPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { BudgetsPage } from './pages/BudgetsPage'
import { WorkPage } from './pages/WorkPage'
import { CalendarPage } from './pages/CalendarPage'
import { SettingsPage } from './pages/SettingsPage'
import { AuthPage } from './pages/AuthPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { ProtectedRoute } from './components/guards/ProtectedRoute'
import { AdminRoute } from './components/guards/AdminRoute'
import { PublicOnlyRoute } from './components/guards/PublicOnlyRoute'

import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage'
import { TermsPage } from './pages/TermsPage'

export function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <BrowserRouter>
            <Routes>
          {/* ================= PUBLIC ONLY ROUTES ================= */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />
            <Route path="/auth" element={<AuthPage />} />
          </Route>

          {/* ================= GENERAL PUBLIC COMPLIANCE PAGES ================= */}
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />

          {/* ================= ONBOARDING GATE ================= */}
          <Route element={<ProtectedRoute />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>

          {/* ================= PROTECTED USER APP ROUTES ================= */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="dashboard" element={<Navigate to="/" replace />} />
              <Route path="wallets" element={<WalletsPage />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="budgets" element={<BudgetsPage />} />
              <Route path="work" element={<WorkPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* ================= PROTECTED ADMINISTRATOR ROUTES ================= */}
          <Route element={<AdminRoute />}>
            <Route element={<AppLayout />}>
              <Route path="admin" element={<AdminDashboardPage />} />
              <Route path="admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="admin/users" element={<AdminDashboardPage />} />
              <Route path="admin/audit-logs" element={<AdminDashboardPage />} />
            </Route>
          </Route>

          {/* ================= CATCH-ALL ================= */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  </ThemeProvider>
</AuthProvider>
)
}

export default App
