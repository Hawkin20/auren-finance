import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardPage } from './pages/DashboardPage'
import { WalletsPage } from './pages/WalletsPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { SettingsPage } from './pages/SettingsPage'
import { AuthPage } from './pages/AuthPage'
import { PlaceholderPage } from './pages/PlaceholderPage'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Standalone Auth Screen */}
          <Route path="/auth" element={<AuthPage />} />

          {/* Main App Layout */}
          <Route path="/" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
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

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
