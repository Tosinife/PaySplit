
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

const getStatus = (run) =>
  String(run.status || 'recorded').toLowerCase()

const statusStyle = (status) => {
  if (['completed', 'success', 'successful', 'posted'].includes(status)) {
    return 'bg-emerald-50 text-emerald-700'
  }

  if (['failed', 'rejected', 'cancelled', 'canceled'].includes(status)) {
    return 'bg-red-50 text-red-700'
  }

  if (['pending', 'processing', 'queued'].includes(status)) {
    return 'bg-amber-50 text-amber-700'
  }

  return 'bg-slate-100 text-slate-600'
}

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

  const getRunDate = (run) =>
    run.created_at ||
    run.processed_at ||
    run.executed_at ||
    run.updated_at

  const getDestinationName = (allocation) => {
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

      return beneficiary?.account_holder_name || 'Beneficiary destination'
    }

    return 'Destination'
  }

  const filteredRuns = useMemo(() => {
    return runs.filter((run) => {
      const status = getStatus(run)

      const matchesFilter =
        filter === 'all' ||
        (filter === 'completed' &&
          ['completed', 'success', 'successful', 'posted'].includes(status)) ||
        (filter === 'pending' &&
          ['pending', 'processing', 'queued'].includes(status)) ||
        (filter === 'failed' &&
          ['failed', 'rejected', 'cancelled', 'canceled'].includes(status))

      const query = search.trim().toLowerCase()

      const matchesSearch =
        !query ||
        String(run.id || '').toLowerCase().includes(query) ||
        status.includes(query) ||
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
      'Status',
    ]

    const rows = filteredRuns.map((run) => [
      run.id || '',
      getRunDate(run) || '',
      Number(run.salary_amount_minor || 0) / 100,
      Number(run.allocated_amount_minor || 0) / 100,
      Number(run.remaining_amount_minor || 0) / 100,
      run.currency || 'NGN',
      run.status || 'Recorded',
    ])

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
    <div className="min-h-screen bg-[#F7F8FC] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Heading */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-500">
              Track your salary allocations
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[#172554] sm:text-3xl">
              Transactions & Splits History
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review your recorded salary split activity.
            </p>
          </div>

          <button
            onClick={exportCSV}
            disabled={filteredRuns.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={18} />
            Export Statement CSV
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button onClick={() => setError('')} aria-label="Dismiss error">
              <X size={18} />
            </button>
          </div>
        )}

        {/* Summary cards */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total split runs</p>
              <ReceiptText size={20} className="text-blue-700" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#172554]">
              {runs.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total salary processed</p>
              <Wallet size={20} className="text-blue-700" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#172554]">
              {formatMoney(totalSalary)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total allocated</p>
              <ArrowDownLeft size={20} className="text-emerald-600" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#172554]">
              {formatMoney(totalAllocated)}
            </p>
          </div>
        </div>

        {/* History table */}
        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-6 py-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#172554]">
                Split History
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your recorded salary allocation runs.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search split history"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 sm:w-60"
                />
              </div>

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
              >
                <option value="all">All statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <LoaderCircle
                className="animate-spin text-blue-700"
                size={30}
              />
            </div>
          ) : filteredRuns.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <ReceiptText
                className="mx-auto mb-4 text-slate-400"
                size={40}
              />
              <h3 className="font-semibold text-slate-900">
                No split records found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                {runs.length === 0
                  ? 'Your salary split records will appear here when available.'
                  : 'Try changing your search or status filter.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Reference</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Salary amount</th>
                    <th className="px-6 py-4 font-semibold">Allocated</th>
                    <th className="px-6 py-4 font-semibold">Remaining</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Details</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRuns.map((run, index) => {
                    const status = getStatus(run)
                    const currency = run.currency || 'NGN'

                    return (
                      <tr
                        key={run.id || index}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-4 font-semibold text-slate-800">
                          {run.id ? `#${run.id}` : `Split ${index + 1}`}
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {formatDate(getRunDate(run))}
                        </td>

                        <td className="px-6 py-4 text-slate-700">
                          {formatMoney(run.salary_amount_minor, currency)}
                        </td>

                        <td className="px-6 py-4 font-semibold text-slate-800">
                          {formatMoney(run.allocated_amount_minor, currency)}
                        </td>

                        <td className="px-6 py-4 text-slate-600">
                          {formatMoney(run.remaining_amount_minor, currency)}
                        </td>

                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(status)}`}>
                            {['completed', 'success', 'successful', 'posted'].includes(status) ? (
                              <CheckCircle2 size={13} />
                            ) : ['failed', 'rejected', 'cancelled', 'canceled'].includes(status) ? (
                              <XCircle size={13} />
                            ) : (
                              <Clock3 size={13} />
                            )}
                            {status}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <button
                            onClick={() => setSelectedRun(run)}
                            className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-900"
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
            <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-500">
              Showing {filteredRuns.length} of {runs.length} split records
            </div>
          )}
        </div>
      </div>

      {/* Transaction details panel */}
      {selectedRun && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          onClick={() => setSelectedRun(null)}
        >
          <aside
            className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-7 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Split transaction details
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#172554]">
                  {selectedRun.id
                    ? `Split #${selectedRun.id}`
                    : 'Split details'}
                </h2>
              </div>

              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close details"
              >
                <X size={21} />
              </button>
            </div>

            <div className="mb-6 rounded-2xl bg-[#172554] p-6 text-white">
              <p className="text-sm text-blue-100">
                Salary amount
              </p>
              <p className="mt-2 text-3xl font-bold">
                {formatMoney(
                  selectedRun.salary_amount_minor,
                  selectedRun.currency
                )}
              </p>
              <p className="mt-4 text-sm text-blue-100">
                {formatDate(getRunDate(selectedRun))}
              </p>
            </div>

            <div className="mb-7 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-xs text-slate-500">Allocated</p>
                <p className="mt-2 font-bold text-[#172554]">
                  {formatMoney(
                    selectedRun.allocated_amount_minor,
                    selectedRun.currency
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-xs text-slate-500">Remaining</p>
                <p className="mt-2 font-bold text-[#172554]">
                  {formatMoney(
                    selectedRun.remaining_amount_minor,
                    selectedRun.currency
                  )}
                </p>
              </div>
            </div>

            <div className="mb-7">
              <p className="mb-2 text-sm text-slate-500">Status</p>
              <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(getStatus(selectedRun))}`}>
                {getStatus(selectedRun)}
              </span>
            </div>

            <div>
              <h3 className="mb-4 font-bold text-[#172554]">
                Allocation breakdown
              </h3>

              {selectedAllocations.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                  No allocation details were returned for this split run.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedAllocations.map((allocation, index) => (
                    <div
                      key={allocation.id || index}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                          {allocation.destination_type === 'beneficiary' ? (
                            <Users size={18} />
                          ) : (
                            <Wallet size={18} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {getDestinationName(allocation)}
                          </p>
                          <p className="mt-1 text-xs capitalize text-slate-500">
                            {allocation.destination_type || 'Allocation'}
                          </p>
                        </div>
                      </div>

                      <p className="shrink-0 text-sm font-bold text-[#172554]">
                        {formatMoney(
                          allocation.allocated_amount_minor,
                          selectedRun.currency
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
