import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardPage } from './pages/DashboardPage'
import { WalletsPage } from './pages/WalletsPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { SettingsPage } from './pages/SettingsPage'
import { AuthPage } from './pages/AuthPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { ProtectedRoute } from './components/guards/ProtectedRoute'
import { AdminRoute } from './components/guards/AdminRoute'
import { PublicOnlyRoute } from './components/guards/PublicOnlyRoute'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* ================= PUBLIC ONLY ROUTES ================= */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />
            <Route path="/auth" element={<AuthPage />} />
          </Route>

          {/* ================= GENERAL PUBLIC PAGES ================= */}
          <Route
            path="/terms"
            element={
              <PlaceholderPage
                title="Terms of Service"
                subtitle="AUREN Finance Platform Terms"
                phaseNumber={1}
                description="Our standard terms protecting user data integrity, account ownership, and privacy."
              />
            }
          />
          <Route
            path="/privacy"
            element={
              <PlaceholderPage
                title="Privacy Policy"
                subtitle="Data Protection & Zero-Knowledge Security"
                phaseNumber={1}
                description="We never sell, share, or access your private financial transactions without explicit compliance authorization."
              />
            }
          />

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
              <Route
                path="budgets"
                element={
                  <PlaceholderPage
                    title="Budgets & Goals"
                    subtitle="Manage monthly category spending limits and savings goals"
                    phaseNumber={5}
                    description="Dito ise-set ang maximum na budget sa kuryente, tubig, grocery, at savings goals para kay Mama."
                  />
                }
              />
              <Route
                path="work"
                element={
                  <PlaceholderPage
                    title="Work & Attendance Tracking"
                    subtitle="Track shift hours, clock-ins, breaks, and overtime"
                    phaseNumber={6}
                    description="Attendance tracker para sa shifts at oras ng trabaho para automated ang computation ng sahod."
                  />
                }
              />
              <Route
                path="calendar"
                element={
                  <PlaceholderPage
                    title="Calendar & Due Dates"
                    subtitle="Track bills due dates, paydays, and family milestones"
                    phaseNumber={8}
                    description="Araw-araw na kalendaryo para sa bayaran ng kuryente, tubig, upa, at sahod."
                  />
                }
              />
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
    </AuthProvider>
  )
}

export default App
