
import { useEffect, useMemo, useState } from 'react'
import {
  Wallet,
  ArrowDownLeft,
  ChartNoAxesCombined,
  Target,
  LoaderCircle,
  TrendingUp,
  ReceiptText,
} from 'lucide-react'

import {
  getSplitHistory,
  getWallets,
  getSplitRules,
} from '../services/api'

const money = (minor = 0, currency = 'NGN') =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: currency || 'NGN',
    maximumFractionDigits: 2,
  }).format(Number(minor || 0) / 100)

const getRunDate = (run) =>
  run.created_at ||
  run.processed_at ||
  run.executed_at ||
  run.updated_at

const shortDate = (value) => {
  if (!value) return 'Date unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleDateString('en-NG', {
    day: '2-digit',
    month: 'short',
  })
}

export default function Analytics() {
  const [runs, setRuns] = useState([])
  const [wallets, setWallets] = useState([])
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadAnalytics() {
      setLoading(true)
      setError('')

      try {
        const [historyData, walletData, ruleData] =
          await Promise.all([
            getSplitHistory(),
            getWallets(),
            getSplitRules(),
          ])

        setRuns(historyData.runs || [])
        setWallets(walletData.wallets || [])
        setRules(ruleData.rules || [])
      } catch (err) {
        setError(err.message || 'Could not load analytics.')
      } finally {
        setLoading(false)
      }
    }

    loadAnalytics()
  }, [])

  const analytics = useMemo(() => {
    const totalSalary = runs.reduce(
      (sum, run) =>
        sum + Number(run.salary_amount_minor || 0),
      0
    )

    const totalAllocated = runs.reduce(
      (sum, run) =>
        sum + Number(run.allocated_amount_minor || 0),
      0
    )

    const totalRemaining = runs.reduce(
      (sum, run) =>
        sum + Number(run.remaining_amount_minor || 0),
      0
    )

    const walletBalance = wallets.reduce(
      (sum, wallet) =>
        sum + Number(wallet.balance_minor || 0),
      0
    )

    const activeRules = rules.filter(
      (rule) => rule.is_active
    ).length

    const currency =
      runs[0]?.currency ||
      wallets[0]?.currency ||
      'NGN'

    return {
      totalSalary,
      totalAllocated,
      totalRemaining,
      walletBalance,
      activeRules,
      currency,
    }
  }, [runs, wallets, rules])

  const chartRuns = useMemo(() => {
    return [...runs]
      .filter((run) => getRunDate(run))
      .sort(
        (a, b) =>
          new Date(getRunDate(a)) - new Date(getRunDate(b))
      )
      .slice(-6)
  }, [runs])

  const maxChartValue = Math.max(
    1,
    ...chartRuns.map((run) =>
      Math.max(
        Number(run.salary_amount_minor || 0),
        Number(run.allocated_amount_minor || 0)
      )
    )
  )

  const walletRanking = [...wallets].sort(
    (a, b) =>
      Number(b.balance_minor || 0) -
      Number(a.balance_minor || 0)
  )

  const allocationPercentage =
    analytics.totalSalary > 0
      ? Math.min(
          100,
          (analytics.totalAllocated / analytics.totalSalary) * 100
        )
      : 0

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle
          size={32}
          className="animate-spin text-blue-700"
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F8FC] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Page heading */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-slate-500">
            Understand your money movement
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[#172554] sm:text-3xl">
            Analytics
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            An overview of your recorded salary splits and wallet balances.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Summary cards */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Salary processed
              </p>
              <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
                <TrendingUp size={20} />
              </div>
            </div>
            <p className="mt-4 text-2xl font-bold text-[#172554]">
              {money(analytics.totalSalary, analytics.currency)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Across {runs.length} recorded split runs
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Total allocated
              </p>
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                <ArrowDownLeft size={20} />
              </div>
            </div>
            <p className="mt-4 text-2xl font-bold text-[#172554]">
              {money(analytics.totalAllocated, analytics.currency)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              {allocationPercentage.toFixed(1)}% of recorded salary
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Wallet balances
              </p>
              <div className="rounded-xl bg-violet-50 p-2 text-violet-700">
                <Wallet size={20} />
              </div>
            </div>
            <p className="mt-4 text-2xl font-bold text-[#172554]">
              {money(analytics.walletBalance, analytics.currency)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Across {wallets.length} wallets
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Active split rules
              </p>
              <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
                <Target size={20} />
              </div>
            </div>
            <p className="mt-4 text-2xl font-bold text-[#172554]">
              {analytics.activeRules}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Of {rules.length} total rules
            </p>
          </div>
        </div>

        {/* Charts */}
        <div className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-3">

          {/* Salary allocation chart */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
            <div className="mb-6">
              <h2 className="font-bold text-[#172554]">
                Salary allocation overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Salary processed compared with allocated amounts.
              </p>
            </div>

            <div className="mb-5 flex flex-wrap gap-5 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-700" />
                Salary processed
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Allocated
              </div>
            </div>

            {chartRuns.length === 0 ? (
              <div className="flex min-h-56 items-center justify-center rounded-xl bg-slate-50 text-center text-sm text-slate-500">
                No dated split records available for the chart yet.
              </div>
            ) : (
              <div className="flex h-64 items-end gap-3 border-b border-slate-200 px-2 pb-2 sm:gap-5">
                {chartRuns.map((run, index) => {
                  const salary = Number(
                    run.salary_amount_minor || 0
                  )
                  const allocated = Number(
                    run.allocated_amount_minor || 0
                  )

                  const salaryHeight =
                    (salary / maxChartValue) * 100

                  const allocatedHeight =
                    (allocated / maxChartValue) * 100

                  return (
                    <div
                      key={run.id || index}
                      className="flex h-full min-w-0 flex-1 flex-col justify-end"
                    >
                      <div className="flex h-full items-end justify-center gap-1">
                        <div
                          title={`Salary: ${money(salary, run.currency)}`}
                          style={{ height: `${salaryHeight}%` }}
                          className="w-3 rounded-t-md bg-blue-700 sm:w-5"
                        />
                        <div
                          title={`Allocated: ${money(allocated, run.currency)}`}
                          style={{ height: `${allocatedHeight}%` }}
                          className="w-3 rounded-t-md bg-emerald-500 sm:w-5"
                        />
                      </div>

                      <p className="mt-3 truncate text-center text-[10px] text-slate-500 sm:text-xs">
                        {shortDate(getRunDate(run))}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Allocation breakdown */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-bold text-[#172554]">
              Allocation breakdown
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Recorded salary distribution.
            </p>

            <div className="my-8 flex justify-center">
              <div
                className="flex h-44 w-44 items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(#1D4ED8 0% ${allocationPercentage}%, #E2E8F0 ${allocationPercentage}% 100%)`,
                }}
              >
                <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                  <p className="text-2xl font-bold text-[#172554]">
                    {allocationPercentage.toFixed(1)}%
                  </p>
                  <p className="text-xs text-slate-500">
                    Allocated
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <span className="h-3 w-3 rounded-full bg-blue-700" />
                  Allocated
                </div>
                <span className="text-sm font-semibold text-[#172554]">
                  {money(analytics.totalAllocated, analytics.currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <span className="h-3 w-3 rounded-full bg-slate-200" />
                  Remaining
                </div>
                <span className="text-sm font-semibold text-[#172554]">
                  {money(analytics.totalRemaining, analytics.currency)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Wallets and recent activity */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-[#172554]">
                  Wallet overview
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Current balances in your destinations.
                </p>
              </div>
              <Wallet className="text-blue-700" size={21} />
            </div>

            {walletRanking.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                No wallets available yet.
              </p>
            ) : (
              <div className="space-y-4">
                {walletRanking.map((wallet) => {
                  const balance = Number(wallet.balance_minor || 0)
                  const target = Number(wallet.target_minor || 0)
                  const progress = target > 0
                    ? Math.min(100, (balance / target) * 100)
                    : 0

                  return (
                    <div key={wallet.id}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {wallet.name}
                          </p>
                          <p className="text-xs capitalize text-slate-400">
                            {wallet.category}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-bold text-[#172554]">
                          {money(balance, wallet.currency)}
                        </p>
                      </div>

                      {target > 0 && (
                        <>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-700"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <p className="mt-1 text-right text-xs text-slate-400">
                            {progress.toFixed(1)}% of target
                          </p>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-[#172554]">
                  Recent split activity
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your latest recorded salary splits.
                </p>
              </div>
              <ReceiptText className="text-blue-700" size={21} />
            </div>

            {runs.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                No split activity available yet.
              </p>
            ) : (
              <div className="space-y-4">
                {runs.slice(0, 5).map((run, index) => (
                  <div
                    key={run.id || index}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
                        <ArrowDownLeft size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          Salary split
                        </p>
                        <p className="text-xs text-slate-400">
                          {shortDate(getRunDate(run))}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[#172554]">
                        {money(
                          run.allocated_amount_minor,
                          run.currency
                        )}
                      </p>
                      <p className="text-xs capitalize text-slate-400">
                        {run.status || 'Recorded'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
