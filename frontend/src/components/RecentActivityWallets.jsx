import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ChevronRight, Wallet } from 'lucide-react'

function formatMoney(amountMinor = 0, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format((Number(amountMinor) || 0) / 100)
}

function formatDate(date) {
  if (!date) return 'Date unavailable'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Date unavailable'
  }

  return parsedDate.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getStatusBadgeClass(status = '') {
  const normalized = status.toLowerCase()

  if (normalized === 'completed') {
    return 'bg-[#34C759]/12 text-[#238A3E]'
  }
  if (['pending', 'processing', 'partially_completed'].includes(normalized)) {
    return 'bg-[#FF9638]/15 text-[#B85A00]'
  }
  if (normalized === 'failed') {
    return 'bg-[#FF3830]/12 text-[#C9211A]'
  }
  return 'bg-[#F2F4F7] text-[#555555]'
}

function RecentActivityWallets({ data }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const runs = data?.runs || []
  const wallets = data?.wallets || []

  const filteredRuns = useMemo(() => {
    return runs.filter((run) => {
      const status = (run.status || '').toLowerCase()
      const matchesFilter =
        filter === 'all' ||
        (filter === 'completed' && status === 'completed') ||
        (filter === 'pending' &&
          ['pending', 'processing', 'partially_completed'].includes(status)) ||
        (filter === 'failed' && status === 'failed')

      const matchesSearch = [
        run.status,
        run.id,
        run.currency,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase())

      return matchesFilter && matchesSearch
    })
  }, [runs, filter, search])

  return (
    <section className="mx-4 mb-24 grid grid-cols-1 gap-4 sm:mx-6 lg:mx-8 lg:mb-8 xl:grid-cols-[1.55fr_1fr]">

      {/* Recent Split Activity */}
      <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
              Recent Activity & Splits
            </h2>
            <p className="mt-0.5 text-xs text-[#767676]">
              Your latest salary split activity
            </p>
          </div>

          <Link
            to="/transactions"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
          >
            View Full Ledger <ChevronRight size={14} />
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {['all', 'completed', 'pending', 'failed'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                filter === item
                  ? 'bg-[#0088FF] text-white'
                  : 'bg-[#F7F7F7] text-[#555555] hover:bg-[#EAEAEA] hover:text-[#111827]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="relative mt-4">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#767676]"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search split activity..."
            className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] py-2.5 pl-10 pr-4 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
          />
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left">
            <thead>
              <tr className="border-b border-[#EFEFEF] text-[11px] font-semibold uppercase tracking-wide text-[#767676]">
                <th className="pb-3">Date</th>
                <th className="pb-3">Activity</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Allocated</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F5F5F5]">
              {filteredRuns.map((run) => (
                <tr
                  key={run.id}
                  className="text-xs transition hover:bg-[#FBFBFB]"
                >
                  <td className="whitespace-nowrap py-3.5 text-[#555555]">
                    {formatDate(run.created_at)}
                  </td>

                  <td className="py-3.5 pr-3">
                    <p className="font-semibold text-[#111827]">
                      Salary split
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#767676]">
                      Salary: {formatMoney(
                        run.salary_amount_minor,
                        run.currency || 'NGN'
                      )}
                    </p>
                  </td>

                  <td className="py-3.5">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${getStatusBadgeClass(
                        run.status
                      )}`}
                    >
                      {(run.status || 'unknown').replaceAll('_', ' ')}
                    </span>
                  </td>

                  <td className="whitespace-nowrap py-3.5 text-right font-semibold text-[#000000]">
                    {formatMoney(
                      run.allocated_amount_minor,
                      run.currency || 'NGN'
                    )}
                  </td>
                </tr>
              ))}

              {filteredRuns.length === 0 && (
                <tr>
                  <td
                    colSpan="4"
                    className="py-10 text-center text-xs text-[#767676]"
                  >
                    No matching split activity found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Wallets */}
      <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
              Wallets
            </h2>
            <p className="mt-0.5 text-xs text-[#767676]">
              Your current wallet balances
            </p>
          </div>

          <Link
            to="/wallets"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
          >
            View all <ChevronRight size={14} />
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {wallets.map((wallet) => {
            const balance = Number(wallet.balance_minor || 0)
            const target = Number(wallet.target_minor || 0)
            const progress =
              target > 0
                ? Math.min((balance / target) * 100, 100)
                : null

            return (
              <div
                key={wallet.id}
                className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-3.5 transition hover:border-[#E2E8F0]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                      <Wallet size={18} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111827]">
                        {wallet.name}
                      </p>
                      <p className="mt-0.5 text-[11px] capitalize text-[#767676]">
                        {wallet.category}
                      </p>
                    </div>
                  </div>

                  <p className="shrink-0 text-sm font-bold text-[#000000]">
                    {formatMoney(balance, wallet.currency || 'NGN')}
                  </p>
                </div>

                {progress !== null && (
                  <div className="mt-3.5">
                    <div className="mb-1.5 flex justify-between text-[11px] text-[#767676]">
                      <span>Goal progress</span>
                      <span className="font-medium text-[#111827]">
                        {progress.toFixed(1)}%
                      </span>
                    </div>

                    <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
                      <div
                        className="h-full rounded-full bg-[#0088FF] transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <p className="mt-1.5 text-[11px] text-[#767676]">
                      Target: {formatMoney(target, wallet.currency || 'NGN')}
                    </p>
                  </div>
                )}
              </div>
            )
          })}

          {wallets.length === 0 && (
            <div className="rounded-xl bg-[#FBFBFB] py-10 text-center">
              <Wallet className="mx-auto text-[#767676]/50" size={28} />
              <p className="mt-2.5 text-sm font-medium text-[#323232]">
                No wallet yet
              </p>
              <p className="mt-1 text-xs text-[#767676]">
                You have no wallet to display yet.
              </p>
              <Link
                to="/wallets"
                className="mt-3 inline-block text-xs font-semibold text-[#0088FF] hover:underline"
              >
                Create a wallet
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default RecentActivityWallets