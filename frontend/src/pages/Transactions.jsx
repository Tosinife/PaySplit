
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Download,
  ArrowDownLeft,
  Clock3,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  LoaderCircle,
  ReceiptText,
  Wallet,
  Users,
} from 'lucide-react'

import {
  getSplitHistory,
  getWallets,
  getBeneficiaries,
} from '../services/api'

const formatMoney = (minor = 0, currency = 'NGN') =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: currency || 'NGN',
    maximumFractionDigits: 2,
  }).format(Number(minor || 0) / 100)

const formatDate = (value) => {
  if (!value) return 'Date unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getRunDate = (run) =>
  run.created_at ||
  run.processed_at ||
  run.executed_at ||
  run.updated_at

const getStatus = (run) =>
  String(run?.status || 'recorded').toLowerCase()

const getStatusLabel = (status) => {
  const labels = {
    completed: 'Completed',
    success: 'Completed',
    successful: 'Completed',
    posted: 'Completed',
    partially_completed: 'Partially Completed',
    partial: 'Partially Completed',
    pending: 'Pending',
    processing: 'Processing',
    queued: 'Queued',
    failed: 'Failed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    canceled: 'Cancelled',
    recorded: 'Recorded',
    allocated: 'Allocated',
    skipped: 'Skipped',
  }

  return labels[String(status || '').toLowerCase()] ||
    String(status || 'Recorded').replaceAll('_', ' ')
}

const completedStatuses = [
  'completed',
  'success',
  'successful',
  'posted',
]

const partialStatuses = [
  'partially_completed',
  'partial',
]

const pendingStatuses = [
  'pending',
  'processing',
  'queued',
]

const failedStatuses = [
  'failed',
  'rejected',
  'cancelled',
  'canceled',
]

const statusStyle = (status) => {
  if (completedStatuses.includes(status)) {
    return 'bg-[#34C759]/12 text-[#238A3E]'
  }

  if (partialStatuses.includes(status)) {
    return 'bg-[#FF9638]/15 text-[#B55900]'
  }

  if (failedStatuses.includes(status)) {
    return 'bg-[#FF3830]/12 text-[#C9211A]'
  }

  if (pendingStatuses.includes(status)) {
    return 'bg-[#FF9638]/15 text-[#B55900]'
  }

  if (status === 'allocated') {
    return 'bg-[#34C759]/12 text-[#238A3E]'
  }

  if (status === 'skipped') {
    return 'bg-[#FF9638]/15 text-[#B55900]'
  }

  return 'bg-[#F7F7F7] text-[#555555]'
}

const getAllocationStatus = (allocation) =>
  String(allocation?.status || 'recorded').toLowerCase()

const getAllocationStatusStyle = (status) =>
  statusStyle(status)

const getRequestedAmount = (allocation) => {
  if (allocation?.requested_amount_minor !== undefined &&
      allocation?.requested_amount_minor !== null) {
    return Number(allocation.requested_amount_minor)
  }

  if (allocation?.configured_amount_minor_snapshot !== undefined &&
      allocation?.configured_amount_minor_snapshot !== null) {
    return Number(allocation.configured_amount_minor_snapshot)
  }

  return null
}

const getAllocatedAmount = (allocation) => {
  if (allocation?.allocated_amount_minor !== undefined &&
      allocation?.allocated_amount_minor !== null) {
    return Number(allocation.allocated_amount_minor)
  }

  return 0
}

const getRuleName = (allocation) =>
  allocation?.rule_name_snapshot ||
  allocation?.rule_name ||
  allocation?.name ||
  null

export default function Transactions() {
  const [runs, setRuns] = useState([])
  const [wallets, setWallets] = useState([])
  const [beneficiaries, setBeneficiaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [selectedRun, setSelectedRun] = useState(null)

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [historyData, walletData, beneficiaryData] =
        await Promise.all([
          getSplitHistory(),
          getWallets(),
          getBeneficiaries(),
        ])

      setRuns(historyData.runs || [])
      setWallets(walletData.wallets || [])
      setBeneficiaries(beneficiaryData.beneficiaries || [])
    } catch (err) {
      setError(err.message || 'Could not load split history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const getDestinationName = (allocation) => {
    if (allocation.destination_name_snapshot) {
      return allocation.destination_name_snapshot
    }

    if (allocation.destination_name) {
      return allocation.destination_name
    }

    if (allocation.destination_type === 'wallet') {
      const wallet = wallets.find(
        (item) => String(item.id) === String(allocation.wallet_id)
      )

      return wallet?.name || 'Wallet destination'
    }

    if (allocation.destination_type === 'beneficiary') {
      const beneficiary = beneficiaries.find(
        (item) =>
          String(item.id) === String(allocation.beneficiary_id)
      )

      return beneficiary?.account_holder_name ||
        'Beneficiary destination'
    }

    return 'Destination'
  }

  const filteredRuns = useMemo(() => {
    return runs.filter((run) => {
      const status = getStatus(run)

      const matchesFilter =
        filter === 'all' ||
        (filter === 'completed' &&
          completedStatuses.includes(status)) ||
        (filter === 'partially_completed' &&
          partialStatuses.includes(status)) ||
        (filter === 'pending' &&
          pendingStatuses.includes(status)) ||
        (filter === 'failed' &&
          failedStatuses.includes(status))

      const query = search.trim().toLowerCase()

      const matchesSearch =
        !query ||
        String(run.id || '').toLowerCase().includes(query) ||
        status.includes(query) ||
        getStatusLabel(status).toLowerCase().includes(query) ||
        formatDate(getRunDate(run)).toLowerCase().includes(query)

      return matchesFilter && matchesSearch
    })
  }, [runs, filter, search])

  const totalAllocated = runs.reduce(
    (total, run) =>
      total + Number(run.allocated_amount_minor || 0),
    0
  )

  const totalSalary = runs.reduce(
    (total, run) =>
      total + Number(run.salary_amount_minor || 0),
    0
  )

  function exportCSV() {
    if (filteredRuns.length === 0) {
      setError('There are no records to export.')
      return
    }

    const headers = [
      'Split Reference',
      'Date',
      'Salary Amount',
      'Allocated Amount',
      'Remaining Amount',
      'Currency',
      'Split Status',
      'Rule Name',
      'Destination',
      'Destination Type',
      'Requested Amount',
      'Actual Allocated Amount',
      'Priority',
      'Allocation Status',
      'Skip Reason',
    ]

    const rows = []

    filteredRuns.forEach((run) => {
      const allocations = run.allocations || []

      if (allocations.length === 0) {
        rows.push([
          run.id || '',
          getRunDate(run) || '',
          Number(run.salary_amount_minor || 0) / 100,
          Number(run.allocated_amount_minor || 0) / 100,
          Number(run.remaining_amount_minor || 0) / 100,
          run.currency || 'NGN',
          getStatusLabel(getStatus(run)),
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ])

        return
      }

      allocations.forEach((allocation) => {
        const requested = getRequestedAmount(allocation)
        const allocated = getAllocatedAmount(allocation)

        rows.push([
          run.id || '',
          getRunDate(run) || '',
          Number(run.salary_amount_minor || 0) / 100,
          Number(run.allocated_amount_minor || 0) / 100,
          Number(run.remaining_amount_minor || 0) / 100,
          run.currency || 'NGN',
          getStatusLabel(getStatus(run)),
          getRuleName(allocation) || '',
          getDestinationName(allocation),
          allocation.destination_type || '',
          requested === null ? '' : requested / 100,
          allocated / 100,
          allocation.priority ?? '',
          getStatusLabel(getAllocationStatus(allocation)),
          allocation.skip_reason || '',
        ])
      })
    })

    const escapeCSV = (value) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'paysplit-split-history.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()

    URL.revokeObjectURL(url)
  }

  const selectedAllocations = selectedRun?.allocations || []

  return (
    <div className="min-h-screen bg-[#F7F7F7] px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">

        {/* Heading */}
        <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#767676]">
              Track your salary allocations
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
              Transactions &amp; Splits History
            </h1>

            <p className="mt-1.5 text-xs text-[#767676] sm:text-sm">
              Review your recorded salary split activity.
            </p>
          </div>

          <button
            onClick={exportCSV}
            disabled={filteredRuns.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EFEFEF] bg-white px-5 py-3 text-xs font-semibold text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:bg-[#FBFBFB] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <Download size={17} className="text-[#0088FF]" />
            Export Statement CSV
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 px-4 py-3 text-xs font-medium text-[#C9211A] sm:text-sm">
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="rounded-lg p-1 hover:bg-[#FF3830]/10"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Summary cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#767676]">Total split runs</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <ReceiptText size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#000000]">
              {runs.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#767676]">
                Total salary processed
              </p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <Wallet size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#000000]">
              {formatMoney(totalSalary)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#767676]">Total allocated</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#34C759]/12 text-[#238A3E]">
                <ArrowDownLeft size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#0088FF]">
              {formatMoney(totalAllocated)}
            </p>
          </div>
        </div>

        {/* History table */}
        <div className="overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-col justify-between gap-4 border-b border-[#EFEFEF] px-6 py-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-bold text-[#111827] sm:text-lg">
                Split History
              </h2>
              <p className="mt-1 text-xs text-[#767676] sm:text-sm">
                Your recorded salary allocation runs.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#767676]"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search split history"
                  className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] py-2.5 pl-10 pr-4 text-xs text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15 sm:w-64 sm:text-sm"
                />
              </div>

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-2.5 text-xs font-medium text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15 sm:text-sm"
              >
                <option value="all">All statuses</option>
                <option value="completed">Completed</option>
                <option value="partially_completed">Partially Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <LoaderCircle
                className="animate-spin text-[#0088FF]"
                size={30}
              />
            </div>
          ) : filteredRuns.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <ReceiptText
                className="mx-auto mb-4 text-[#767676]/60"
                size={40}
              />
              <h3 className="font-semibold text-[#111827]">
                No split records found
              </h3>
              <p className="mt-2 text-sm text-[#767676]">
                {runs.length === 0
                  ? 'Your salary split records will appear here when available.'
                  : 'Try changing your search or status filter.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-wide text-[#767676]">
                  <tr>
                    <th className="px-6 py-3.5">Reference</th>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Salary amount</th>
                    <th className="px-6 py-3.5">Allocated</th>
                    <th className="px-6 py-3.5">Remaining</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Details</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F5F5F5]">
                  {filteredRuns.map((run, index) => {
                    const status = getStatus(run)
                    const currency = run.currency || 'NGN'

                    return (
                      <tr
                        key={run.id || index}
                        className="transition hover:bg-[#FBFBFB]"
                      >
                        <td className="px-6 py-4 text-xs font-semibold text-[#111827] sm:text-sm">
                          {run.id ? `#${run.id}` : `Split ${index + 1}`}
                        </td>

                        <td className="px-6 py-4 text-xs text-[#555555] sm:text-sm">
                          {formatDate(getRunDate(run))}
                        </td>

                        <td className="px-6 py-4 text-xs text-[#555555] sm:text-sm">
                          {formatMoney(run.salary_amount_minor, currency)}
                        </td>

                        <td className="px-6 py-4 text-xs font-bold text-[#0088FF] sm:text-sm">
                          {formatMoney(run.allocated_amount_minor, currency)}
                        </td>

                        <td className="px-6 py-4 text-xs text-[#555555] sm:text-sm">
                          {formatMoney(run.remaining_amount_minor, currency)}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(status)}`}
                          >
                            {completedStatuses.includes(status) ? (
                              <CheckCircle2 size={13} />
                            ) : failedStatuses.includes(status) ? (
                              <XCircle size={13} />
                            ) : (
                              <Clock3 size={13} />
                            )}
                            {getStatusLabel(status)}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <button
                            onClick={() => setSelectedRun(run)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1] sm:text-sm"
                          >
                            <Eye size={16} />
                            View
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (
            <div className="border-t border-[#EFEFEF] px-6 py-4 text-xs text-[#767676]">
              Showing {filteredRuns.length} of {runs.length} split records
            </div>
          )}
        </div>
      </div>

      {/* Transaction details panel */}
      {selectedRun && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45"
          onClick={() => setSelectedRun(null)}
        >
          <aside
            className="h-full w-full max-w-lg overflow-y-auto border-l border-[#EFEFEF] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.25)] sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-7 flex items-start justify-between border-b border-[#EFEFEF] pb-4">
              <div>
                <p className="text-xs font-medium text-[#767676] sm:text-sm">
                  Split transaction details
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#000000]">
                  {selectedRun.id
                    ? `Split #${selectedRun.id}`
                    : 'Split details'}
                </h2>
              </div>

              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-lg p-2 text-[#767676] transition hover:bg-[#F7F7F7] hover:text-[#111827]"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-6 rounded-2xl bg-[#0088FF] p-6 text-white shadow-[0_10px_25px_rgba(0,136,255,0.25)]">
              <p className="text-xs font-medium text-white/80 sm:text-sm">
                Salary amount
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight">
                {formatMoney(
                  selectedRun.salary_amount_minor,
                  selectedRun.currency
                )}
              </p>
              <p className="mt-4 text-xs text-white/80 sm:text-sm">
                {formatDate(getRunDate(selectedRun))}
              </p>
            </div>

            <div className="mb-7 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-4">
                <p className="text-xs text-[#767676]">Allocated</p>
                <p className="mt-2 text-base font-bold text-[#0088FF]">
                  {formatMoney(
                    selectedRun.allocated_amount_minor,
                    selectedRun.currency
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-4">
                <p className="text-xs text-[#767676]">Remaining</p>
                <p className="mt-2 text-base font-bold text-[#111827]">
                  {formatMoney(
                    selectedRun.remaining_amount_minor,
                    selectedRun.currency
                  )}
                </p>
              </div>
            </div>

            <div className="mb-7">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#767676]">
                Status
              </p>
              <span
                className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(getStatus(selectedRun))}`}
              >
                {getStatusLabel(getStatus(selectedRun))}
              </span>
            </div>

            <div>
              <h3 className="mb-4 text-sm font-bold text-[#111827] sm:text-base">
                Allocation breakdown
              </h3>

              {selectedAllocations.length === 0 ? (
                <p className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-5 text-xs text-[#767676] sm:text-sm">
                  No allocation details were returned for this split run.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedAllocations.map((allocation, index) => {
                    const allocationStatus =
                      getAllocationStatus(allocation)

                    const requestedAmount =
                      getRequestedAmount(allocation)

                    const allocatedAmount =
                      getAllocatedAmount(allocation)

                    const ruleName =
                      getRuleName(allocation)

                    return (
                      <div
                        key={allocation.id || index}
                        className="rounded-xl border border-[#EFEFEF] bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="rounded-xl bg-[#0088FF]/10 p-2.5 text-[#0088FF]">
                              {allocation.destination_type === 'beneficiary' ? (
                                <Users size={18} />
                              ) : (
                                <Wallet size={18} />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#111827]">
                                {ruleName || getDestinationName(allocation)}
                              </p>
                              <p className="mt-1 text-xs capitalize text-[#767676]">
                                {allocation.destination_type || 'Allocation'}
                                {' · '}
                                {getDestinationName(allocation)}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${getAllocationStatusStyle(allocationStatus)}`}
                          >
                            {getStatusLabel(allocationStatus)}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#F5F5F5] pt-3">
                          <div>
                            <p className="text-xs text-[#767676]">
                              Requested amount
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#111827]">
                              {requestedAmount === null
                                ? 'Not recorded'
                                : formatMoney(
                                    requestedAmount,
                                    selectedRun.currency
                                  )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-[#767676]">
                              Allocated amount
                            </p>
                            <p className="mt-1 text-sm font-bold text-[#0088FF]">
                              {formatMoney(
                                allocatedAmount,
                                selectedRun.currency
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-[#767676]">
                              Priority
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#111827]">
                              {allocation.priority ?? 'Not recorded'}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-[#767676]">
                              Allocation type
                            </p>
                            <p className="mt-1 text-sm font-semibold capitalize text-[#111827]">
                              {allocation.allocation_type_snapshot ||
                                allocation.allocation_type ||
                                'Not recorded'}
                            </p>
                          </div>
                        </div>

                        {allocation.skip_reason && (
                          <div className="mt-3 rounded-lg bg-[#FF9638]/10 p-3">
                            <p className="text-xs font-semibold text-[#B55900]">
                              Skip reason
                            </p>
                            <p className="mt-1 text-xs text-[#555555]">
                              {String(allocation.skip_reason).replaceAll('_', ' ')}
                            </p>
                          </div>
                        )}

                        {allocationStatus === 'pending' && (
                          <p className="mt-3 text-xs text-[#B55900]">
                            This allocation is pending confirmation. It should
                            not be treated as a completed beneficiary payout.
                          </p>
                        )}

                        {!ruleName && (
                          <p className="mt-3 text-[11px] text-[#767676]">
                            Historical rule name was not recorded for this allocation.
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
