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

  let styles = 'bg-[#F2F4F7] text-[#555555]'
  let label = status || 'Unknown'

  if (type === 'verification') {
    if (normalized === 'verified') {
      styles = 'bg-[#34C759]/12 text-[#238A3E]'
      label = 'Verified'
    } else if (normalized === 'rejected') {
      styles = 'bg-[#FF3830]/12 text-[#C9211A]'
      label = 'Rejected'
    } else {
      styles = 'bg-[#FF9638]/15 text-[#B85A00]'
      label = 'Pending'
    }
  } else {
    if (['confirmed', 'successful', 'completed'].includes(normalized)) {
      styles = 'bg-[#34C759]/12 text-[#238A3E]'
      label =
        normalized === 'confirmed'
          ? 'Completed'
          : normalized.charAt(0).toUpperCase() + normalized.slice(1)
    } else if (['pending', 'processing', 'review'].includes(normalized)) {
      styles = 'bg-[#FF9638]/15 text-[#B85A00]'
      label = normalized.charAt(0).toUpperCase() + normalized.slice(1)
    } else if (['failed', 'rejected'].includes(normalized)) {
      styles = 'bg-[#FF3830]/12 text-[#C9211A]'
      label = normalized.charAt(0).toUpperCase() + normalized.slice(1)
    } else {
      label = status || 'Unknown'
    }
  }

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${styles}`}
    >
      {label}
    </span>
  )
}

function SearchField({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-[240px]">
      <Search
        size={15}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#767676]"
      />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] py-2 pl-9 pr-3 text-xs text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
      />
    </div>
  )
}

function EmptyState({ children }) {
  return (
    <div className="px-4 py-10 text-center text-sm text-[#767676]">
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
      [user.full_name, user.email, user.phone, user.kyc_status].some((value) =>
        String(value || '').toLowerCase().includes(term)
      )
    )
  }, [users, search])

  const visibleUsers = showAll ? filteredUsers : filteredUsers.slice(0, 5)

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="space-y-4 border-b border-[#EFEFEF] p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] sm:text-base">
              Recent Users
            </h2>
            <p className="mt-0.5 text-xs text-[#767676]">
              Recently registered employees
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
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
            <thead className="bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-wide text-[#767676]">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F5F5F5]">
              {visibleUsers.map((user) => (
                <tr key={user.id} className="transition hover:bg-[#FBFBFB]">
                  <td className="px-4 py-3.5">
                    <p className="max-w-[160px] truncate text-xs font-semibold text-[#111827] sm:text-sm">
                      {user.full_name || 'Unnamed user'}
                    </p>
                    <p className="mt-0.5 max-w-[160px] truncate text-xs text-[#767676]">
                      {user.email || user.phone || '—'}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#555555]">
                    {formatDate(user.created_at)}
                  </td>

                  <td className="px-4 py-3.5">
                    <StatusBadge
                      status={user.kyc_status}
                      type="verification"
                    />
                  </td>

                  <td className="px-4 py-3.5">
                    <StatusBadge status={user.status || user.account_status} />
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <Link
                      to="/admin/users"
                      title="View user management"
                      aria-label="View user management"
                      className="inline-flex rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-2 text-[#414141] transition hover:border-[#0088FF]/30 hover:bg-[#0088FF]/10 hover:text-[#0088FF]"
                    >
                      <Eye size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-[#EFEFEF] px-5 py-3.5">
        <span className="text-xs text-[#767676]">
          Showing {visibleUsers.length} of {filteredUsers.length} users
        </span>

        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
        >
          <span>{showAll ? 'Show Less' : 'View Full List'}</span>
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
    <section className="min-w-0 overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="space-y-4 border-b border-[#EFEFEF] p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] sm:text-base">
              Recent Salary Payment
            </h2>
            <p className="mt-0.5 text-xs text-[#767676]">
              Latest salary payment records
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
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
            <thead className="bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-wide text-[#767676]">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Pay ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F5F5F5]">
              {visiblePayments.map((payment) => (
                <tr key={payment.id} className="transition hover:bg-[#FBFBFB]">
                  <td className="px-4 py-3.5">
                    <p className="max-w-[140px] truncate text-xs font-semibold text-[#111827] sm:text-sm">
                      {payment.user?.full_name || 'Unknown user'}
                    </p>
                    <p className="mt-0.5 max-w-[140px] truncate text-xs text-[#767676]">
                      {payment.user?.email || '—'}
                    </p>
                  </td>

                  <td className="max-w-[130px] truncate px-4 py-3.5 text-xs text-[#555555]">
                    {payment.reference || payment.id || '—'}
                  </td>

                  <td className="px-4 py-3.5">
                    <StatusBadge status={payment.status} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-[#0088FF] sm:text-sm">
                    {formatAmount(payment.amount_minor, payment.currency)}
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => downloadPayment(payment)}
                      title="Download payment record"
                      aria-label="Download payment record"
                      className="inline-flex rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-2 text-[#414141] transition hover:border-[#0088FF]/30 hover:bg-[#0088FF]/10 hover:text-[#0088FF]"
                    >
                      <Download size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-[#EFEFEF] px-5 py-3.5">
        <span className="text-xs text-[#767676]">
          Showing {visiblePayments.length} of {filteredPayments.length} records
        </span>

        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
        >
          <span>{showAll ? 'Show Less' : 'View Full List'}</span>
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
    <div className="min-h-screen bg-[#F7F7F7] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-[#767676]">
              <ShieldCheck size={14} className="text-[#0088FF]" />
              <span>Dashboard</span>
              <span>/</span>
              <span className="font-semibold text-[#111827]">Overview</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
              Overview
            </h1>

            <p className="mt-1 text-sm text-[#767676]">
              Monitor users and salary payment activity across PaySplit.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EFEFEF] bg-white px-4 py-2.5 text-xs font-semibold text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:bg-[#FBFBFB] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <RefreshCw
              size={15}
              className={loading ? 'animate-spin text-[#0088FF]' : ''}
            />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#FF3830]/25 bg-[#FF3830]/10 p-4 text-sm text-[#C9211A] sm:flex-row sm:items-center sm:justify-between">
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
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#767676] sm:text-sm">
                Total Users
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <Users size={18} />
              </div>
            </div>
            <p className="mt-3.5 text-2xl font-bold tracking-tight text-[#000000]">
              {loading ? '—' : Number(totalUsers).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#767676] sm:text-sm">
                Verified Users
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#34C759]/12 text-[#238A3E]">
                <ShieldCheck size={18} />
              </div>
            </div>
            <p className="mt-3.5 text-2xl font-bold tracking-tight text-[#000000]">
              {loading ? '—' : Number(verifiedUsers).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#767676] sm:text-sm">
                Pending Verification
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF9638]/15 text-[#B85A00]">
                <Users size={18} />
              </div>
            </div>
            <p className="mt-3.5 text-2xl font-bold tracking-tight text-[#000000]">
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