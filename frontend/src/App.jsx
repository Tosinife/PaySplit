
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'

function ProtectedRoute() {
  const token = localStorage.getItem('access_token')

  return token ? <Outlet /> : <Navigate to="/login" replace />
}

function Beneficiaries() {
  return <h1>Beneficiaries</h1>
}

function SplitRules() {
  return <h1>Split Rules</h1>
}

function Transactions() {
  return <h1>Transactions</h1>
}

function Wallets() {
  return <h1>My Wallets</h1>
}

function Analytics() {
  return <h1>Analytics</h1>
}

function Settings() {
  return <h1>Settings</h1>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/beneficiaries" element={<Beneficiaries />} />
            <Route path="/split-rules" element={<SplitRules />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/wallets" element={<Wallets />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
