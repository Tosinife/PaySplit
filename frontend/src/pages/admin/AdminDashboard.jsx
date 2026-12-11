
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Eye,
  Download,
  RefreshCw,
  ShieldCheck,
  Users,
  CreditCard,
  ArrowUpRight,
} from 'lucide-react'

import {
  getAdminDashboard,
  getAdminUsers,
  getAdminSalaryPayments,
} from '../../services/adminApi'

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatAmount(amountMinor, currency = 'NGN') {
  const amount = Number(amountMinor)

  if (!Number.isFinite(amount)) return '—'

  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      maximumFractionDigits: 2,
    }).format(amount / 100)
  } catch {
    return `${currency || 'NGN'} ${(amount / 100).toLocaleString()}`
  }
}

function StatusBadge({ status, type = 'payment' }) {
  const normalized = String(status || '').toLowerCase()

  let styles = 'bg-slate-100 text-slate-600'
  let label = status || 'Unknown'

  if (type === 'verification') {
    if (normalized === 'verified') {
      styles = 'bg-emerald-50 text-emerald-700'
      label = 'Verified'
    } else if (normalized === 'rejected') {
      styles = 'bg-red-50 text-red-700'
      label = 'Rejected'
    } else {
      styles = 'bg-amber-50 text-amber-700'
      label = 'Pending'
    }
  } else {
    if (['confirmed', 'successful', 'completed'].includes(normalized)) {
      styles = 'bg-emerald-50 text-emerald-700'
      label = normalized === 'confirmed' ? 'Completed' :
        normalized.charAt(0).toUpperCase() + normalized.slice(1)
    } else if (['pending', 'processing', 'review'].includes(normalized)) {
      styles = 'bg-amber-50 text-amber-700'
      label = normalized.charAt(0).toUpperCase() + normalized.slice(1)
    } else if (['failed', 'rejected'].includes(normalized)) {
      styles = 'bg-red-50 text-red-700'
      label = normalized.charAt(0).toUpperCase() + normalized.slice(1)
    } else {
      label = status || 'Unknown'
    }
  }

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${styles}`}>
      {label}
    </span>
  )
}

function SearchField({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-[220px]">
      <Search
        size={16}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </div>
  )
}

function EmptyState({ children }) {
  return (
    <div className="px-4 py-10 text-center text-sm text-slate-500">
      {children}
    </div>
  )
}

function downloadPayment(payment) {
  const rows = [
    ['Field', 'Value'],
    ['Payment ID', payment.id || ''],
    ['Pay ID / Reference', payment.reference || ''],
    ['Employee', payment.user?.full_name || ''],
    ['Email', payment.user?.email || ''],
    ['Amount', formatAmount(payment.amount_minor, payment.currency)],
    ['Status', payment.status || ''],
    ['Date', formatDate(payment.created_at)],
  ]

  const csv = rows
    .map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = `paysplit-payment-${payment.reference || payment.id || 'record'}.csv`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  URL.revokeObjectURL(url)
}

function RecentUsersCard({ users, loading, search, setSearch }) {
  const [showAll, setShowAll] = useState(false)

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return users

    return users.filter((user) =>
      [
        user.full_name,
        user.email,
        user.phone,
        user.kyc_status,
      ].some((value) => String(value || '').toLowerCase().includes(term))
    )
  }, [users, search])

  const visibleUsers = showAll ? filteredUsers : filteredUsers.slice(0, 5)

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="space-y-4 border-b border-slate-100 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">Recent Users</h2>
            <p className="mt-1 text-xs text-slate-500">
              Recently registered employees
            </p>
          </div>

          <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
            <Users size={18} />
          </div>
        </div>

        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search users..."
        />
      </div>

      {loading ? (
        <EmptyState>Loading users...</EmptyState>
      ) : filteredUsers.length === 0 ? (
        <EmptyState>No users found.</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {visibleUsers.map((user) => (
                <tr key={user.id} className="transition hover:bg-slate-50">
                  <td className="px-4 py-4">
                    <p className="max-w-[160px] truncate font-semibold text-slate-800">
                      {user.full_name || 'Unnamed user'}
                    </p>
                    <p className="mt-1 max-w-[160px] truncate text-xs text-slate-400">
                      {user.email || user.phone || '—'}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                    {formatDate(user.created_at)}
                  </td>

                  <td className="px-4 py-4">
                    <StatusBadge
                      status={user.kyc_status}
                      type="verification"
                    />
                  </td>

                  <td className="px-4 py-4">
                    <StatusBadge status={user.status || user.account_status} />
                  </td>

                  <td className="px-4 py-4 text-right">
                    <Link
                      to="/admin/users"
                      title="View user management"
                      aria-label="View user management"
                      className="inline-flex rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Eye size={16} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
        <span className="text-xs text-slate-500">
          Showing {visibleUsers.length} of {filteredUsers.length} users
        </span>

        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
        >
          {showAll ? 'Show Less' : 'View Full List'}
          <ArrowUpRight size={14} />
        </button>
      </div>
    </section>
  )
}

function RecentPaymentsCard({ payments, loading, search, setSearch }) {
  const [showAll, setShowAll] = useState(false)

  const filteredPayments = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return payments

    return payments.filter((payment) =>
      [
        payment.user?.full_name,
        payment.user?.email,
        payment.reference,
        payment.status,
        payment.currency,
      ].some((value) => String(value || '').toLowerCase().includes(term))
    )
  }, [payments, search])

  const visiblePayments = showAll
    ? filteredPayments
    : filteredPayments.slice(0, 5)

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="space-y-4 border-b border-slate-100 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">
              Recent Salary Payment
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Latest salary payment records
            </p>
          </div>

          <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
            <CreditCard size={18} />
          </div>
        </div>

        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search payments..."
        />
      </div>

      {loading ? (
        <EmptyState>Loading salary payments...</EmptyState>
      ) : filteredPayments.length === 0 ? (
        <EmptyState>No salary payment records found.</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Pay ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {visiblePayments.map((payment) => (
                <tr key={payment.id} className="transition hover:bg-slate-50">
                  <td className="px-4 py-4">
                    <p className="max-w-[140px] truncate font-semibold text-slate-800">
                      {payment.user?.full_name || 'Unknown user'}
                    </p>
                    <p className="mt-1 max-w-[140px] truncate text-xs text-slate-400">
                      {payment.user?.email || '—'}
                    </p>
                  </td>

                  <td className="max-w-[130px] truncate px-4 py-4 text-xs text-slate-600">
                    {payment.reference || payment.id || '—'}
                  </td>

                  <td className="px-4 py-4">
                    <StatusBadge status={payment.status} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 font-semibold text-blue-700">
                    {formatAmount(payment.amount_minor, payment.currency)}
                  </td>

                  <td className="px-4 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => downloadPayment(payment)}
                      title="Download payment record"
                      aria-label="Download payment record"
                      className="inline-flex rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Download size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
        <span className="text-xs text-slate-500">
          Showing {visiblePayments.length} of {filteredPayments.length} records
        </span>

        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
        >
          {showAll ? 'Show Less' : 'View Full List'}
          <ArrowUpRight size={14} />
        </button>
      </div>
    </section>
  )
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [users, setUsers] = useState([])
  const [payments, setPayments] = useState([])

  const [userSearch, setUserSearch] = useState('')
  const [paymentSearch, setPaymentSearch] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    try {
      setLoading(true)
      setError('')

      const [dashboardResult, usersResult, paymentsResult] =
        await Promise.all([
          getAdminDashboard(),
          getAdminUsers(),
          getAdminSalaryPayments(50),
        ])

      setDashboard(dashboardResult || {})

      const userList = Array.isArray(usersResult)
        ? usersResult
        : usersResult?.users || []

      const paymentList = Array.isArray(paymentsResult)
        ? paymentsResult
        : paymentsResult?.payments || []

      setUsers(userList)
      setPayments(paymentList)
    } catch (err) {
      setError(err?.message || 'Unable to load the admin dashboard.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const totalUsers = dashboard?.total_users ?? users.length
  const verifiedUsers = dashboard?.verified_users ?? 0
  const pendingUsers = dashboard?.unverified_users ?? 0

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={14} />
              <span>Dashboard</span>
              <span>/</span>
              <span className="font-medium text-slate-700">Overview</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Overview
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Monitor users and salary payment activity across PaySplit.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
            <p>{error}</p>
            <button
              type="button"
              onClick={loadDashboard}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Overview metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Users</p>
              <Users size={19} className="text-blue-700" />
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              {loading ? '—' : Number(totalUsers).toLocaleString()}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Verified Users</p>
              <ShieldCheck size={19} className="text-emerald-600" />
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              {loading ? '—' : Number(verifiedUsers).toLocaleString()}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Pending Verification</p>
              <Users size={19} className="text-amber-600" />
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              {loading ? '—' : Number(pendingUsers).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Figma-style two-column activity panels */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
          <RecentUsersCard
            users={users}
            loading={loading}
            search={userSearch}
            setSearch={setUserSearch}
          />

          <RecentPaymentsCard
            payments={payments}
            loading={loading}
            search={paymentSearch}
            setSearch={setPaymentSearch}
          />
        </div>
      </div>
    </div>
  )
}
