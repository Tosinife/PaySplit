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
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#F7F7F7]">
        <LoaderCircle
          size={30}
          className="animate-spin text-[#0088FF]"
        />
        <p className="text-xs font-medium text-[#767676]">
          Loading analytics...
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">

        {/* Page heading */}
        <div className="mb-7">
          <div className="mb-2 flex items-center gap-2 text-xs text-[#767676]">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-semibold text-[#111827]">Analytics</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
            Analytics
          </h1>

          <p className="mt-1.5 text-sm text-[#767676]">
            An overview of your recorded salary splits and wallet balances.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-[#FF3830]/20 bg-[#FF3830]/10 px-4 py-3 text-sm font-medium text-[#C9211A]">
            {error}
          </div>
        )}

        {/* Summary cards */}
        <div className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">

          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#767676]">
                Salary processed
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <TrendingUp size={18} />
              </div>
            </div>
            <p className="mt-3.5 truncate text-xl font-bold tracking-tight text-[#000000] sm:text-2xl">
              {money(analytics.totalSalary, analytics.currency)}
            </p>
            <p className="mt-1.5 text-xs text-[#767676]">
              Across {runs.length} recorded split runs
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#767676]">
                Total allocated
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#34C759]/12 text-[#238A3E]">
                <ArrowDownLeft size={18} />
              </div>
            </div>
            <p className="mt-3.5 truncate text-xl font-bold tracking-tight text-[#000000] sm:text-2xl">
              {money(analytics.totalAllocated, analytics.currency)}
            </p>
            <p className="mt-1.5 text-xs text-[#34C759] font-medium">
              {allocationPercentage.toFixed(1)}% of recorded salary
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#767676]">
                Wallet balances
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <Wallet size={18} />
              </div>
            </div>
            <p className="mt-3.5 truncate text-xl font-bold tracking-tight text-[#000000] sm:text-2xl">
              {money(analytics.walletBalance, analytics.currency)}
            </p>
            <p className="mt-1.5 text-xs text-[#767676]">
              Across {wallets.length} active wallets
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#767676]">
                Active split rules
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF9638]/15 text-[#B85A00]">
                <Target size={18} />
              </div>
            </div>
            <p className="mt-3.5 text-xl font-bold tracking-tight text-[#000000] sm:text-2xl">
              {analytics.activeRules}
            </p>
            <p className="mt-1.5 text-xs text-[#767676]">
              Of {rules.length} total rules
            </p>
          </div>
        </div>

        {/* Charts */}
        <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.85fr_1fr]">

          {/* Salary allocation chart */}
          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
                  Salary Allocation & Split Cash Flow
                </h2>
                <p className="mt-0.5 text-xs text-[#767676]">
                  Salary processed compared with allocated amounts.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#555555]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0088FF]" />
                  <span>Salary processed</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#111827]" />
                  <span>Allocated</span>
                </div>
              </div>
            </div>

            {chartRuns.length === 0 ? (
              <div className="flex min-h-56 items-center justify-center rounded-xl bg-[#FBFBFB] text-center text-sm text-[#767676]">
                No dated split records available for the chart yet.
              </div>
            ) : (
              <div className="flex h-64 items-end gap-3 border-b border-dashed border-[#E5E7EB] px-2 pb-3 pt-4 sm:gap-5">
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
                      <div className="flex h-full items-end justify-center gap-1.5">
                        <div
                          title={`Salary: ${money(salary, run.currency)}`}
                          style={{ height: `${salaryHeight}%` }}
                          className="w-3.5 rounded-t-lg bg-[#0088FF] transition-all duration-300 hover:bg-[#007CE8] sm:w-6"
                        />
                        <div
                          title={`Allocated: ${money(allocated, run.currency)}`}
                          style={{ height: `${allocatedHeight}%` }}
                          className="w-3.5 rounded-t-lg bg-[#111827] transition-all duration-300 hover:bg-[#323232] sm:w-6"
                        />
                      </div>

                      <p className="mt-3 truncate text-center text-[10px] font-medium text-[#767676] sm:text-xs">
                        {shortDate(getRunDate(run))}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Allocation breakdown */}
          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
            <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
              Salary Partition
            </h2>
            <p className="mt-0.5 text-xs text-[#767676]">
              Recorded salary distribution.
            </p>

            <div className="my-7 flex justify-center">
              <div
                className="flex h-44 w-44 items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(#0088FF 0% ${allocationPercentage}%, #111827 ${allocationPercentage}% 100%)`,
                }}
              >
                <div className="flex h-[134px] w-[134px] flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
                  <p className="text-[11px] font-medium text-[#767676]">
                    Total Partitioned
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#000000]">
                    {allocationPercentage.toFixed(1)}%
                  </p>
                  <p className="text-[10px] text-[#767676]">
                    of salary
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FBFBFB] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 text-xs font-medium text-[#414141] sm:text-sm">
                  <span className="h-3.5 w-1 rounded-full bg-[#0088FF]" />
                  <span>Allocated</span>
                </div>
                <span className="text-xs font-bold text-[#000000] sm:text-sm">
                  {money(analytics.totalAllocated, analytics.currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FBFBFB] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 text-xs font-medium text-[#414141] sm:text-sm">
                  <span className="h-3.5 w-1 rounded-full bg-[#111827]" />
                  <span>Remaining</span>
                </div>
                <span className="text-xs font-bold text-[#000000] sm:text-sm">
                  {money(analytics.totalRemaining, analytics.currency)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Wallets and recent activity */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">

          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
                  Wallet overview
                </h2>
                <p className="mt-0.5 text-xs text-[#767676]">
                  Current balances in your destinations.
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <Wallet size={18} />
              </div>
            </div>

            {walletRanking.length === 0 ? (
              <div className="rounded-xl bg-[#FBFBFB] p-6 text-center text-sm text-[#767676]">
                No wallets available yet.
              </div>
            ) : (
              <div className="space-y-3.5">
                {walletRanking.map((wallet) => {
                  const balance = Number(wallet.balance_minor || 0)
                  const target = Number(wallet.target_minor || 0)
                  const progress = target > 0
                    ? Math.min(100, (balance / target) * 100)
                    : 0

                  return (
                    <div
                      key={wallet.id}
                      className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-3.5"
                    >
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#111827]">
                            {wallet.name}
                          </p>
                          <p className="text-xs capitalize text-[#767676]">
                            {wallet.category}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-bold text-[#000000]">
                          {money(balance, wallet.currency)}
                        </p>
                      </div>

                      {target > 0 && (
                        <>
                          <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
                            <div
                              className="h-full rounded-full bg-[#0088FF] transition-all duration-300"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <p className="mt-1.5 text-right text-[11px] font-medium text-[#767676]">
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

          <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
                  Recent split activity
                </h2>
                <p className="mt-0.5 text-xs text-[#767676]">
                  Your latest recorded salary splits.
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <ReceiptText size={18} />
              </div>
            </div>

            {runs.length === 0 ? (
              <div className="rounded-xl bg-[#FBFBFB] p-6 text-center text-sm text-[#767676]">
                No split activity available yet.
              </div>
            ) : (
              <div className="divide-y divide-[#F5F5F5]">
                {runs.slice(0, 5).map((run, index) => (
                  <div
                    key={run.id || index}
                    className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                        <ArrowDownLeft size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111827]">
                          Salary split
                        </p>
                        <p className="text-xs text-[#767676]">
                          {shortDate(getRunDate(run))}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[#000000]">
                        {money(
                          run.allocated_amount_minor,
                          run.currency
                        )}
                      </p>
                      <p className="text-[11px] font-medium capitalize text-[#34C759]">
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