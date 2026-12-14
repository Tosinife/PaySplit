
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Users,
  UserCheck,
  UserX,
  Eye,
  ChevronUp,
  ChevronDown,
  Wallet,
  Loader2,
} from 'lucide-react'

import {
  getAdminUsers,
  getAdminUserDetails,
  createDemoSalaryPayment,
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

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—'
  return value
}

function StatusBadge({ status }) {
  const verified = String(status || '').toLowerCase() === 'verified'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        verified
          ? 'bg-[#34C759]/12 text-[#238A3E]'
          : 'bg-[#FF9638]/15 text-[#B85A00]'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          verified ? 'bg-[#34C759]' : 'bg-[#FF9638]'
        }`}
      />
      {verified ? 'Verified' : 'Pending'}
    </span>
  )
}

function SummaryCard({ title, value, description, icon: Icon, badgeClass }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[#767676] sm:text-sm">
            {title}
          </p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-[#000000]">
            {value}
          </p>
          <p className="mt-1.5 text-xs text-[#767676]">{description}</p>
        </div>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            badgeClass || 'bg-[#0088FF]/10 text-[#0088FF]'
          }`}
        >
          <Icon size={18} />
        </div>
      </div>
    </div>
  )
}

function DemoFundingPanel({ user, details, detailsLoading, onFunded }) {
  const [amount, setAmount] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const salaryAccounts = details?.salary_accounts || []
  const demoAccount = salaryAccounts.find(
    (account) =>
      account.provider === 'development' &&
      account.status === 'active' &&
      account.metadata?.demo_only === true
  )

  const profile = details?.profile || user

  const verifiedKyc =
    String(profile?.kyc_status || '').toLowerCase() === 'verified'

  const passedLiveness = (details?.kyc_verifications || []).some(
    (verification) =>
      verification.provider === 'development' &&
      verification.status === 'verified' &&
      verification.liveness_status === 'passed'
  )

  const currency = demoAccount?.currency || 'NGN'
  const numericAmount = Number(amount)
  const amountMinor = Math.round(numericAmount * 100)

  const canFund =
    Boolean(demoAccount) &&
    verifiedKyc &&
    passedLiveness &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    amountMinor > 0

  async function handleFunding(event) {
    event.preventDefault()

    if (!canFund || submitting) return

    const confirmed = window.confirm(
      `You are about to add ${formatAmount(amountMinor, currency)} as DEMO salary funding for ${user.full_name || user.email}.\n\nThis is simulated money, not a real Paystack payment. The user's active split rules will be executed.\n\nContinue?`
    )

    if (!confirmed) return

    try {
      setSubmitting(true)
      setError('')
      setResult(null)

      const reference = `ADMIN-DEMO-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`

      const response = await createDemoSalaryPayment({
        user_id: user.id,
        amount_minor: amountMinor,
        reference,
      })

      setResult(response)
      setAmount('')

      if (onFunded) {
        await onFunded()
      }
    } catch (err) {
      setError(
        err?.message || 'Unable to process demo salary funding.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const split = result?.split
  const allocations = Array.isArray(split?.allocations)
    ? split.allocations
    : []

  return (
    <div className="mt-5 border-t border-[#EFEFEF] pt-5">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
          <Wallet size={18} />
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#111827]">
            Fund User (Demo)
          </h3>
          <p className="text-xs text-[#767676]">
            Simulate a salary payment and execute the user's active split rules.
          </p>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-[#FF9638]/25 bg-[#FF9638]/10 p-3">
        <p className="text-xs font-semibold text-[#B85A00]">
          DEMO TRANSACTION ONLY
        </p>
        <p className="mt-1 text-xs text-[#767676]">
          This action creates simulated salary funding. It does not debit a
          bank account, initiate a Paystack payment, or send real money.
        </p>
      </div>

      {detailsLoading ? (
        <p className="text-xs text-[#767676]">
          Checking the user's demo salary account and verification...
        </p>
      ) : !demoAccount ? (
        <div className="rounded-xl border border-[#FF9638]/25 bg-[#FF9638]/10 p-3 text-xs text-[#B85A00]">
          This user does not have an active demo salary account. Demo funding
          is unavailable.
        </div>
      ) : !verifiedKyc ? (
        <div className="rounded-xl border border-[#FF9638]/25 bg-[#FF9638]/10 p-3 text-xs text-[#B85A00]">
          This user's identity verification is not complete. Verified KYC is
          required before demo funding.
        </div>
      ) : !passedLiveness ? (
        <div className="rounded-xl border border-[#FF9638]/25 bg-[#FF9638]/10 p-3 text-xs text-[#B85A00]">
          This user does not have a passed development liveness verification.
          Demo funding is unavailable.
        </div>
      ) : (
        <>
          <p className="mb-3 text-xs text-[#767676]">
            Active demo salary account currency: <strong>{currency}</strong>
          </p>

          <form
            onSubmit={handleFunding}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor={`demo-amount-${user.id}`}
                className="mb-1.5 block text-xs font-medium text-[#555555]"
              >
                Funding amount ({currency})
              </label>

              <input
                id={`demo-amount-${user.id}`}
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setError('')
                  setResult(null)
                }}
                placeholder="Enter amount"
                disabled={submitting}
                className="w-full rounded-xl border border-[#EFEFEF] bg-white px-3 py-2.5 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:ring-2 focus:ring-[#0088FF]/15 disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={!canFund || submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0088FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Wallet size={15} />
                  Fund Demo Account
                </>
              )}
            </button>
          </form>
        </>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/10 p-3 text-xs text-[#C9211A]">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-xl border border-[#34C759]/25 bg-[#34C759]/10 p-4">
          <p className="text-sm font-semibold text-[#238A3E]">
            Demo salary payment processed
          </p>

          <p className="mt-1 text-xs text-[#555555]">
            {result.message || 'The demo payment request was successful.'}
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[#767676]">Payment reference</p>
              <p className="mt-1 break-all text-xs font-semibold text-[#111827]">
                {result.payment?.salary_payment_id || '—'}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#767676]">Split status</p>
              <p className="mt-1 text-xs font-semibold capitalize text-[#111827]">
                {String(split?.status || 'Processed').replaceAll('_', ' ')}
              </p>
            </div>
          </div>

          {allocations.length > 0 && (
            <div className="mt-4 border-t border-[#34C759]/20 pt-3">
              <p className="mb-2 text-xs font-semibold text-[#111827]">
                Split allocation results
              </p>

              <div className="space-y-2">
                {allocations.map((allocation, index) => (
                  <div
                    key={allocation.id || index}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[#555555]">
                      {allocation.rule_name_snapshot ||
                        allocation.rule_name ||
                        allocation.destination_name ||
                        `Allocation ${index + 1}`}
                    </span>

                    <span className="font-semibold text-[#111827]">
                      {formatAmount(
                        allocation.allocated_amount_minor ??
                          allocation.amount_minor ??
                          allocation.requested_amount_minor,
                        currency
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="mt-3 text-xs text-[#767676]">
            This is a simulated transaction. No real money was transferred.
          </p>
        </div>
      )}
    </div>
  )
}

function AdminUsers() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [expandedUser, setExpandedUser] = useState(null)
  const [userDetails, setUserDetails] = useState({})
  const [detailsLoading, setDetailsLoading] = useState({})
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

  async function toggleExpanded(userId) {
    if (expandedUser === userId) {
      setExpandedUser(null)
      return
    }

    setExpandedUser(userId)

    if (userDetails[userId]) return

    try {
      setDetailsLoading((current) => ({
        ...current,
        [userId]: true,
      }))

      const details = await getAdminUserDetails(userId)

      setUserDetails((current) => ({
        ...current,
        [userId]: details,
      }))
    } catch (err) {
      setUserDetails((current) => ({
        ...current,
        [userId]: {
          loadError: err?.message || 'Could not load user details.',
        },
      }))
    } finally {
      setDetailsLoading((current) => ({
        ...current,
        [userId]: false,
      }))
    }
  }

  async function refreshAfterFunding() {
    await loadUsers(search)
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      {/* Page heading */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs text-[#767676]">
          <span>Dashboard</span>
          <span>/</span>
          <span className="font-semibold text-[#111827]">Manage Users</span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
          Users
        </h1>

        <p className="mt-1 text-sm text-[#767676]">
          Manage and review registered PaySplit users.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Users"
          value={loading ? '—' : users.length}
          description="Registered platform users"
          icon={Users}
          badgeClass="bg-[#0088FF]/10 text-[#0088FF]"
        />

        <SummaryCard
          title="Verified Users"
          value={loading ? '—' : verifiedUsers}
          description="Users who completed verification"
          icon={UserCheck}
          badgeClass="bg-[#34C759]/12 text-[#238A3E]"
        />

        <SummaryCard
          title="Pending Verification"
          value={loading ? '—' : pendingUsers}
          description="Users awaiting verification"
          icon={UserX}
          badgeClass="bg-[#FF9638]/15 text-[#B85A00]"
        />
      </div>

      {/* Users table */}
      <section className="overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col gap-4 border-b border-[#EFEFEF] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111827] sm:text-lg">
              All Employees
            </h2>
            <p className="mt-0.5 text-xs text-[#767676] sm:text-sm">
              View registered users and their account information.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-md"
          >
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#767676]"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search employees..."
                className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] py-2.5 pl-10 pr-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#0088FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] disabled:opacity-60"
            >
              Search
            </button>
          </form>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFEF] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition sm:text-sm ${
                activeFilter === 'all'
                  ? 'bg-[#0088FF] text-white'
                  : 'bg-[#F7F7F7] text-[#555555] hover:bg-[#EAEAEA] hover:text-[#111827]'
              }`}
            >
              All Users
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('verified')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition sm:text-sm ${
                activeFilter === 'verified'
                  ? 'bg-[#0088FF] text-white'
                  : 'bg-[#F7F7F7] text-[#555555] hover:bg-[#EAEAEA] hover:text-[#111827]'
              }`}
            >
              Verified
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('unverified')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition sm:text-sm ${
                activeFilter === 'unverified'
                  ? 'bg-[#0088FF] text-white'
                  : 'bg-[#F7F7F7] text-[#555555] hover:bg-[#EAEAEA] hover:text-[#111827]'
              }`}
            >
              Unverified
            </button>
          </div>

          <span className="text-xs text-[#767676]">
            {loading ? 'Loading users...' : `${filteredUsers.length} users`}
          </span>
        </div>

        {loading ? (
          <div className="px-5 py-16 text-center text-sm text-[#767676]">
            Loading registered users...
          </div>
        ) : error ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-[#C9211A]">{error}</p>
            <button
              type="button"
              onClick={() => loadUsers(search)}
              className="mt-3 text-sm font-semibold text-[#0088FF] hover:underline"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-wide text-[#767676]">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">Country</th>
                  <th className="px-4 py-3.5">Date Joined</th>
                  <th className="px-4 py-3.5">KYC Verification</th>
                  <th className="px-4 py-3.5">Salary Account</th>
                  <th className="px-4 py-3.5">Total Salary Paid</th>
                  <th className="px-4 py-3.5">Pay Date</th>
                  <th className="px-4 py-3.5">Salary Amount</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F5F5F5]">
                {filteredUsers.map((user) => {
                  const isExpanded = expandedUser === user.id
                  const details = userDetails[user.id]

                  return (
                    <tr
                      key={user.id}
                      className="group transition hover:bg-[#FBFBFB]"
                    >
                      <td colSpan="9" className="p-0">
                        <div className="grid grid-cols-[minmax(190px,1.5fr)_minmax(90px,.7fr)_minmax(110px,.8fr)_minmax(120px,.9fr)_minmax(120px,.9fr)_minmax(120px,.9fr)_minmax(100px,.8fr)_minmax(110px,.8fr)_minmax(80px,.5fr)] items-center">
                          <div className="px-5 py-4">
                            <p className="font-semibold text-[#111827]">
                              {user.full_name || 'Unnamed user'}
                            </p>
                            <p className="mt-0.5 max-w-[210px] truncate text-xs text-[#767676]">
                              {displayValue(user.email)}
                            </p>
                          </div>

                          <div className="px-4 py-4 text-xs text-[#555555] sm:text-sm">
                            {displayValue(user.country || user.country_code)}
                          </div>

                          <div className="px-4 py-4 text-xs text-[#555555] sm:text-sm">
                            {formatDate(user.created_at)}
                          </div>

                          <div className="px-4 py-4">
                            <StatusBadge status={user.kyc_status} />
                          </div>

                          <div className="px-4 py-4 text-xs text-[#555555] sm:text-sm">
                            {displayValue(user.salary_account)}
                          </div>

                          <div className="px-4 py-4 text-xs text-[#555555] sm:text-sm">
                            {displayValue(user.total_salary_paid)}
                          </div>

                          <div className="px-4 py-4 text-xs text-[#555555] sm:text-sm">
                            {formatDate(user.pay_date)}
                          </div>

                          <div className="px-4 py-4 text-xs font-bold text-[#000000] sm:text-sm">
                            {displayValue(user.salary_amount)}
                          </div>

                          <div className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => toggleExpanded(user.id)}
                              title={
                                isExpanded
                                  ? 'Hide user details'
                                  : 'View user details'
                              }
                              aria-label={
                                isExpanded
                                  ? 'Hide user details'
                                  : 'View user details'
                              }
                              className="inline-flex items-center justify-center rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-2 text-[#414141] transition hover:border-[#0088FF]/30 hover:bg-[#0088FF]/10 hover:text-[#0088FF]"
                            >
                              {isExpanded ? (
                                <ChevronUp size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-[#EFEFEF] bg-[#FBFBFB] px-5 py-5">
                            {detailsLoading[user.id] ? (
                              <p className="text-xs text-[#767676]">
                                Loading user details...
                              </p>
                            ) : details?.loadError ? (
                              <div>
                                <p className="text-xs text-[#C9211A]">
                                  {details.loadError}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUserDetails((current) => {
                                      const updated = { ...current }
                                      delete updated[user.id]
                                      return updated
                                    })
                                    toggleExpanded(user.id)
                                  }}
                                  className="mt-2 text-xs font-semibold text-[#0088FF] hover:underline"
                                >
                                  Try again
                                </button>
                              </div>
                            ) : details ? (
                              <>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                  <div>
                                    <p className="text-xs text-[#767676]">
                                      Full name
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[#111827]">
                                      {displayValue(
                                        details.profile?.full_name
                                      )}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs text-[#767676]">
                                      Email address
                                    </p>
                                    <p className="mt-1 break-all text-sm font-semibold text-[#111827]">
                                      {displayValue(details.profile?.email)}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs text-[#767676]">
                                      Phone number
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[#111827]">
                                      {displayValue(details.profile?.phone)}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs text-[#767676]">
                                      Preferred currency
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[#111827]">
                                      {displayValue(
                                        details.profile?.preferred_currency
                                      )}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs text-[#767676]">
                                      User ID
                                    </p>
                                    <p className="mt-1 break-all text-xs font-medium text-[#111827]">
                                      {displayValue(details.profile?.id)}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs text-[#767676]">
                                      Joined
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[#111827]">
                                      {formatDate(
                                        details.profile?.created_at
                                      )}
                                    </p>
                                  </div>
                                </div>

                                <DemoFundingPanel
                                  user={user}
                                  details={details}
                                  detailsLoading={detailsLoading[user.id]}
                                  onFunded={refreshAfterFunding}
                                />
                              </>
                            ) : null}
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
                      className="px-5 py-14 text-center text-sm text-[#767676]"
                    >
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-[#EFEFEF] px-5 py-4 text-xs text-[#767676] sm:flex-row sm:items-center sm:justify-between">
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
