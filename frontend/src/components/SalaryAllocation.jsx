import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

function formatMoney(amountMinor = 0, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format((Number(amountMinor) || 0) / 100)
}

function SalaryAllocation({ data }) {
  const latestRun = data?.runs?.[0]
  const allocations = latestRun?.allocations || []

  const salary = Number(latestRun?.salary_amount_minor || 0)
  const allocated = Number(latestRun?.allocated_amount_minor || 0)
  const remaining = Number(latestRun?.remaining_amount_minor || 0)
  const currency = latestRun?.currency || 'NGN'

  const allocationRate =
    salary > 0 ? Math.min((allocated / salary) * 100, 100) : 0

  const walletAllocations = allocations.filter(
    (item) => item.destination_type === 'wallet'
  )

  const beneficiaryAllocations = allocations.filter(
    (item) => item.destination_type === 'beneficiary'
  )

  const walletTotal = walletAllocations.reduce(
    (total, item) => total + Number(item.allocated_amount_minor || 0),
    0
  )

  const beneficiaryTotal = beneficiaryAllocations.reduce(
    (total, item) => total + Number(item.allocated_amount_minor || 0),
    0
  )

  const walletRate = salary > 0 ? (walletTotal / salary) * 100 : 0
  const beneficiaryRate =
    salary > 0 ? (beneficiaryTotal / salary) * 100 : 0
  const remainingRate =
    salary > 0 ? (remaining / salary) * 100 : 0

  return (
    <section className="mx-4 mb-5 grid grid-cols-1 gap-4 sm:mx-6 lg:mx-8 xl:grid-cols-[1.85fr_1fr]">

      {/* Latest Salary Allocation */}
      <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
              Salary Allocation & Split Cash Flow
            </h2>
            <p className="mt-0.5 text-xs text-[#767676]">
              Latest confirmed salary split breakdown
            </p>
          </div>

          {latestRun && (
            <span className="rounded-full bg-[#F7F7F7] px-3 py-1 text-xs font-medium text-[#414141]">
              {allocationRate.toFixed(1)}% allocated
            </span>
          )}
        </div>

        {latestRun ? (
          <>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#767676]">
                  Latest confirmed salary split
                </p>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-[#000000] sm:text-[28px]">
                  {formatMoney(salary, currency)}
                </h3>
              </div>

              <span className="text-xs font-medium text-[#34C759]">
                {allocationRate.toFixed(1)}% of salary partitioned
              </span>
            </div>

            <div className="mt-7">
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                <div
                  className="bg-[#0088FF] transition-all duration-300"
                  style={{ width: `${Math.min(Math.max(walletRate, 0), 100)}%` }}
                  title="Wallet allocations"
                />
                <div
                  className="bg-[#111827] transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      Math.max(beneficiaryRate, 0),
                      Math.max(0, 100 - walletRate)
                    )}%`,
                  }}
                  title="Beneficiary allocations"
                />
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-4 text-xs text-[#555555]">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0088FF]" />
                  Wallets
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#111827]" />
                  Beneficiaries
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
                  Remaining
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                <div className="rounded-xl border border-[#F2F2F2] bg-[#FBFBFB] p-3.5">
                  <p className="text-xs text-[#767676]">Wallets</p>
                  <p className="mt-1.5 truncate text-sm font-bold text-[#000000] sm:text-base">
                    {formatMoney(walletTotal, currency)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#F2F2F2] bg-[#FBFBFB] p-3.5">
                  <p className="text-xs text-[#767676]">Beneficiaries</p>
                  <p className="mt-1.5 truncate text-sm font-bold text-[#000000] sm:text-base">
                    {formatMoney(beneficiaryTotal, currency)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#F2F2F2] bg-[#FBFBFB] p-3.5">
                  <p className="text-xs text-[#767676]">Remaining</p>
                  <p className="mt-1.5 truncate text-sm font-bold text-[#000000] sm:text-base">
                    {formatMoney(remaining, currency)}
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-xl bg-[#FBFBFB] px-4 py-12 text-center">
            <p className="text-sm font-semibold text-[#323232]">
              No salary split yet
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-[#767676]">
              Your allocation summary will appear after a salary payment is confirmed and processed.
            </p>
          </div>
        )}
      </div>

      {/* Salary Partition */}
      <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#111827] sm:text-[15px]">
            Salary Partition
          </h2>

          <Link
            to="/split-rules"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
          >
            See rules <ChevronRight size={14} />
          </Link>
        </div>

        {latestRun ? (
          <>
            <div className="mt-6 flex justify-center">
              <div
                className="relative flex h-44 w-44 items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(#0088FF 0% ${walletRate}%, #111827 ${walletRate}% ${walletRate + beneficiaryRate}%, #E5E7EB ${walletRate + beneficiaryRate}% 100%)`,
                }}
              >
                <div className="flex h-[134px] w-[134px] flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
                  <p className="text-[11px] font-medium text-[#767676]">
                    Spend Account Remainder
                  </p>
                  <p className="mt-1 text-lg font-bold tracking-tight text-[#000000]">
                    {remainingRate.toFixed(1)}%
                  </p>
                  <p className="text-[10px] text-[#767676]">
                    Left for Living
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3.5">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FBFBFB] px-3.5 py-2.5 text-xs sm:text-sm">
                <span className="flex items-center gap-2.5 text-[#414141]">
                  <span className="h-3.5 w-1 rounded-full bg-[#0088FF]" />
                  Wallets
                </span>
                <span className="font-semibold text-[#000000]">
                  {formatMoney(walletTotal, currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FBFBFB] px-3.5 py-2.5 text-xs sm:text-sm">
                <span className="flex items-center gap-2.5 text-[#414141]">
                  <span className="h-3.5 w-1 rounded-full bg-[#111827]" />
                  Beneficiaries
                </span>
                <span className="font-semibold text-[#000000]">
                  {formatMoney(beneficiaryTotal, currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FBFBFB] px-3.5 py-2.5 text-xs sm:text-sm">
                <span className="flex items-center gap-2.5 text-[#414141]">
                  <span className="h-3.5 w-1 rounded-full bg-[#E5E7EB]" />
                  Remaining
                </span>
                <span className="font-semibold text-[#000000]">
                  {formatMoney(remaining, currency)}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="mt-6 flex flex-col items-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-[#F2F4F7]">
              <div className="flex h-[134px] w-[134px] flex-col items-center justify-center rounded-full bg-white text-center">
                <p className="text-[11px] font-medium text-[#767676]">
                  Spend Account Remainder
                </p>
                <p className="mt-1 text-lg font-bold text-[#000000]">
                  {formatMoney(0, currency)}
                </p>
              </div>
            </div>
            <p className="mt-5 text-center text-xs text-[#767676]">
              Your salary partition will appear after your first split run.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

export default SalaryAllocation