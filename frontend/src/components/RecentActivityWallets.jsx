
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
    <section className="mx-6 mb-8 grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">

      {/* Recent Split Activity */}
      <div className="rounded-3xl border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Recent Activity & Splits
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Your latest salary split activity
            </p>
          </div>

          <Link
            to="/transactions"
            className="flex items-center gap-1 text-xs font-medium text-sky-600"
          >
            View history <ChevronRight size={14} />
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {['all', 'completed', 'pending', 'failed'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-3 py-2 text-xs capitalize ${
                filter === item
                  ? 'bg-gray-950 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="relative mt-4">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search split activity..."
            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-sky-500"
          />
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[500px] text-left">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-500">
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Activity</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 text-right font-medium">Allocated</th>
              </tr>
            </thead>

            <tbody>
              {filteredRuns.map((run) => (
                <tr
                  key={run.id}
                  className="border-b border-gray-50 text-xs"
                >
                  <td className="py-4 text-gray-500">
                    {formatDate(run.created_at)}
                  </td>

                  <td className="py-4">
                    <p className="font-medium text-gray-800">
                      Salary split
                    </p>
                    <p className="mt-1 text-gray-400">
                      Salary: {formatMoney(
                        run.salary_amount_minor,
                        run.currency || 'NGN'
                      )}
                    </p>
                  </td>

                  <td className="py-4">
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 capitalize text-gray-700">
                      {(run.status || 'unknown').replaceAll('_', ' ')}
                    </span>
                  </td>

                  <td className="py-4 text-right font-semibold text-gray-800">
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
                    className="py-10 text-center text-xs text-gray-500"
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
      <div className="rounded-3xl border border-gray-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              My Wallets
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Your current wallet balances
            </p>
          </div>

          <Link
            to="/wallets"
            className="flex items-center gap-1 text-xs font-medium text-sky-600"
          >
            View all <ChevronRight size={14} />
          </Link>
        </div>

        <div className="mt-5 space-y-4">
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
                className="rounded-2xl border border-gray-100 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                      <Wallet size={18} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">
                        {wallet.name}
                      </p>
                      <p className="mt-1 text-[10px] capitalize text-gray-500">
                        {wallet.category}
                      </p>
                    </div>
                  </div>

                  <p className="shrink-0 text-sm font-semibold text-gray-900">
                    {formatMoney(balance, wallet.currency || 'NGN')}
                  </p>
                </div>

                {progress !== null && (
                  <div className="mt-4">
                    <div className="mb-2 flex justify-between text-[10px] text-gray-500">
                      <span>Goal progress</span>
                      <span>{progress.toFixed(1)}%</span>
                    </div>

                    <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-sky-600"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <p className="mt-2 text-[10px] text-gray-400">
                      Target: {formatMoney(target, wallet.currency || 'NGN')}
                    </p>
                  </div>
                )}
              </div>
            )
          })}

          {wallets.length === 0 && (
            <div className="py-10 text-center">
              <Wallet className="mx-auto text-gray-300" size={28} />
              <p className="mt-3 text-sm text-gray-600">
                No wallets created yet.
              </p>
              <Link
                to="/wallets"
                className="mt-2 inline-block text-xs font-medium text-sky-600"
              >
                Create your first wallet
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default RecentActivityWallets
