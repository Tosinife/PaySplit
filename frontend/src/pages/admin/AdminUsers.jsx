
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  Eye,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { getAdminUsers } from '../../services/adminApi'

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

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—'
  return value
}

function StatusBadge({ status }) {
  const verified = String(status || '').toLowerCase() === 'verified'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
        verified
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-amber-50 text-amber-700'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          verified ? 'bg-emerald-500' : 'bg-amber-500'
        }`}
      />
      {verified ? 'Verified' : 'Pending'}
    </span>
  )
}

function SummaryCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className="rounded-lg bg-blue-50 p-2.5 text-blue-700">
          <Icon size={19} />
        </div>
      </div>
    </div>
  )
}

function AdminUsers() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [expandedUser, setExpandedUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadUsers(term = '') {
    try {
      setLoading(true)
      setError('')

      const data = await getAdminUsers(term)
      setUsers(data.users || [])
    } catch (err) {
      setError(err.message || 'Could not retrieve users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    setExpandedUser(null)
    loadUsers(search)
  }

  const verifiedUsers = useMemo(
    () =>
      users.filter(
        (user) =>
          String(user.kyc_status || '').toLowerCase() === 'verified'
      ).length,
    [users]
  )

  const pendingUsers = users.length - verifiedUsers

  const filteredUsers = useMemo(() => {
    if (activeFilter === 'verified') {
      return users.filter(
        (user) =>
          String(user.kyc_status || '').toLowerCase() === 'verified'
      )
    }

    if (activeFilter === 'unverified') {
      return users.filter(
        (user) =>
          String(user.kyc_status || '').toLowerCase() !== 'verified'
      )
    }

    return users
  }, [users, activeFilter])

  function toggleExpanded(userId) {
    setExpandedUser((current) => current === userId ? null : userId)
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      {/* Page heading */}
      <div>
        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500">
          <span>Dashboard</span>
          <span>/</span>
          <span className="font-medium text-slate-700">Manage Users</span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Users
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage and review registered PaySplit users.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Users"
          value={loading ? '—' : users.length}
          description="Registered platform users"
          icon={Users}
        />

        <SummaryCard
          title="Verified Users"
          value={loading ? '—' : verifiedUsers}
          description="Users who completed verification"
          icon={UserCheck}
        />

        <SummaryCard
          title="Pending Verification"
          value={loading ? '—' : pendingUsers}
          description="Users awaiting verification"
          icon={UserX}
        />
      </div>

      {/* Users table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              All Employees
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View registered users and their account information.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-md"
          >
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search employees..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
            >
              Search
            </button>
          </form>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeFilter === 'all'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Users
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('verified')}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeFilter === 'verified'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Verified
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('unverified')}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeFilter === 'unverified'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Unverified
            </button>
          </div>

          <span className="text-xs text-slate-500">
            {loading ? 'Loading users...' : `${filteredUsers.length} users`}
          </span>
        </div>

        {loading ? (
          <div className="px-5 py-16 text-center text-sm text-slate-500">
            Loading registered users...
          </div>
        ) : error ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => loadUsers(search)}
              className="mt-3 text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-4 py-4">Country</th>
                  <th className="px-4 py-4">Date Joined</th>
                  <th className="px-4 py-4">KYC Verification</th>
                  <th className="px-4 py-4">Salary Account</th>
                  <th className="px-4 py-4">Total Salary Paid</th>
                  <th className="px-4 py-4">Pay Date</th>
                  <th className="px-4 py-4">Salary Amount</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const isExpanded = expandedUser === user.id

                  return (
                    <tr key={user.id} className="group">
                      <td colSpan="9" className="p-0">
                        <div className="grid grid-cols-[minmax(190px,1.5fr)_minmax(90px,.7fr)_minmax(110px,.8fr)_minmax(120px,.9fr)_minmax(120px,.9fr)_minmax(120px,.9fr)_minmax(100px,.8fr)_minmax(110px,.8fr)_minmax(80px,.5fr)] items-center">
                          <div className="px-5 py-4">
                            <p className="font-semibold text-slate-900">
                              {user.full_name || 'Unnamed user'}
                            </p>
                            <p className="mt-1 max-w-[210px] truncate text-xs text-slate-400">
                              {displayValue(user.email)}
                            </p>
                          </div>

                          <div className="px-4 py-4 text-slate-600">
                            {displayValue(user.country || user.country_code)}
                          </div>

                          <div className="px-4 py-4 text-slate-600">
                            {formatDate(user.created_at)}
                          </div>

                          <div className="px-4 py-4">
                            <StatusBadge status={user.kyc_status} />
                          </div>

                          <div className="px-4 py-4 text-slate-600">
                            {displayValue(user.salary_account)}
                          </div>

                          <div className="px-4 py-4 text-slate-600">
                            {displayValue(user.total_salary_paid)}
                          </div>

                          <div className="px-4 py-4 text-slate-600">
                            {formatDate(user.pay_date)}
                          </div>

                          <div className="px-4 py-4 font-medium text-slate-700">
                            {displayValue(user.salary_amount)}
                          </div>

                          <div className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => toggleExpanded(user.id)}
                              title={isExpanded ? 'Hide user details' : 'View user details'}
                              aria-label={isExpanded ? 'Hide user details' : 'View user details'}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                              {isExpanded ? <ChevronUp size={17} /> : <Eye size={17} />}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-slate-100 bg-slate-50 px-5 py-5">
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                              <div>
                                <p className="text-xs text-slate-500">Full name</p>
                                <p className="mt-1 text-sm font-medium text-slate-800">
                                  {displayValue(user.full_name)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-slate-500">Email address</p>
                                <p className="mt-1 break-all text-sm font-medium text-slate-800">
                                  {displayValue(user.email)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-slate-500">Phone number</p>
                                <p className="mt-1 text-sm font-medium text-slate-800">
                                  {displayValue(user.phone)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-slate-500">Preferred currency</p>
                                <p className="mt-1 text-sm font-medium text-slate-800">
                                  {displayValue(user.preferred_currency)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-slate-500">User ID</p>
                                <p className="mt-1 break-all text-xs font-medium text-slate-800">
                                  {displayValue(user.id)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-slate-500">Joined</p>
                                <p className="mt-1 text-sm font-medium text-slate-800">
                                  {formatDate(user.created_at)}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}

                {!filteredUsers.length && (
                  <tr>
                    <td
                      colSpan="9"
                      className="px-5 py-14 text-center text-sm text-slate-500"
                    >
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing {loading ? '—' : filteredUsers.length} users
          </span>
          <span>PaySplit User Management</span>
        </div>
      </section>
    </div>
  )
}

export default AdminUsers
