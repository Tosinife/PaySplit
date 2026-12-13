import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'

import {
  getCurrentUser,
  logoutUser,
} from './services/api'

import DashboardLayout from './layouts/DashboardLayout'
import AdminLayout from './layouts/AdminLayout'

import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Wallets from './pages/Wallets'
import SplitRules from './pages/SplitRules'
import Transactions from './pages/Transactions'
import Analytics from './pages/Analytics'

import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import Settings from './pages/Settings'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import KYC from './pages/KYC'
import AuthCallback from './pages/AuthCallback'

import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";


function RoleProtectedRoute({ allowedRole }) {
  const [status, setStatus] = useState('checking')
  const [role, setRole] = useState('')

  useEffect(() => {
    let active = true

    async function verifySession() {
      const token = localStorage.getItem('access_token')

      if (!token) {
        if (active) setStatus('unauthenticated')
        return
      }

      try {
        const user = await getCurrentUser()

        if (!active) return

        if (!user.role) {
          logoutUser()
          setStatus('unauthenticated')
          return
        }

        setRole(user.role)
        setStatus('authenticated')
      } catch {
        logoutUser()
        if (active) setStatus('unauthenticated')
      }
    }

    verifySession()

    return () => {
      active = false
    }
  }, [])

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F7F7F7] px-4">
        <LoaderCircle size={30} className="animate-spin text-[#0088FF]" />
        <p className="text-xs font-medium text-[#767676]">
          Checking your account...
        </p>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace />
  }

  if (role !== allowedRole) {
    return (
      <Navigate
        to={role === 'admin' ? '/admin' : '/dashboard'}
        replace
      />
    )
  }

  return <Outlet />
}

function Beneficiaries() {
  return <Navigate to="/wallets" replace />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />


        {/* Administrator-only pages */}
        <Route element={<RoleProtectedRoute allowedRole="admin" />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
          </Route>
        </Route>

        {/* Customer-only pages */}
        <Route element={<RoleProtectedRoute allowedRole="user" />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/beneficiaries" element={<Beneficiaries />} />
            <Route path="/wallets" element={<Wallets />} />
            <Route path="/split-rules" element={<SplitRules />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/kyc" element={<KYC />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App