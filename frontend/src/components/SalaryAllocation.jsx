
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
    <section className="mx-6 mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[2fr_0.9fr]">

      {/* Latest Salary Allocation */}
      <div className="rounded-3xl border border-gray-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-gray-800">
          Salary Allocation & Split Summary
        </h2>

        {latestRun ? (
          <>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs text-gray-500">
                  Latest confirmed salary split
                </p>
                <h3 className="mt-2 text-2xl font-bold text-gray-950">
                  {formatMoney(salary, currency)}
                </h3>
              </div>

              <span className="text-xs text-gray-500">
                {allocationRate.toFixed(1)}% allocated
              </span>
            </div>

            <div className="mt-8">
              <div className="flex h-5 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="bg-sky-700 transition-all"
                  style={{ width: `${walletRate}%` }}
                  title="Wallet allocations"
                />
                <div
                  className="bg-gray-950 transition-all"
                  style={{ width: `${beneficiaryRate}%` }}
                  title="Beneficiary allocations"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-600">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sky-700" />
                  Wallets
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-gray-950" />
                  Beneficiaries
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-gray-300" />
                  Remaining
                </span>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-gray-500">Wallets</p>
                  <p className="mt-2 font-semibold text-gray-950">
                    {formatMoney(walletTotal, currency)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Beneficiaries</p>
                  <p className="mt-2 font-semibold text-gray-950">
                    {formatMoney(beneficiaryTotal, currency)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Remaining</p>
                  <p className="mt-2 font-semibold text-gray-950">
                    {formatMoney(remaining, currency)}
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="py-14 text-center">
            <p className="text-sm font-medium text-gray-700">
              No salary split yet
            </p>
            <p className="mt-2 text-xs text-gray-500">
              Your allocation summary will appear after a salary payment is confirmed and processed.
            </p>
          </div>
        )}
      </div>

      {/* Salary Partition */}
      <div className="rounded-3xl border border-gray-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-800">
            Salary Partition
          </h2>

          <Link
            to="/split-rules"
            className="flex items-center gap-1 text-xs font-medium text-sky-600"
          >
            View rules <ChevronRight size={14} />
          </Link>
        </div>

        {latestRun ? (
          <>
            <div className="mt-6 flex justify-center">
              <div
                className="relative flex h-44 w-44 items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(#1674A8 0% ${walletRate}%, #111827 ${walletRate}% ${walletRate + beneficiaryRate}%, #E5E7EB ${walletRate + beneficiaryRate}% 100%)`,
                }}
              >
                <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white text-center">
                  <p className="text-xs text-gray-500">Remaining</p>
                  <p className="mt-1 text-lg font-bold text-gray-950">
                    {remainingRate.toFixed(1)}%
                  </p>
                  <p className="text-[10px] text-gray-500">
                    of salary
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-gray-600">
                  <span className="h-3 w-1 rounded bg-sky-700" />
                  Wallet allocations
                </span>
                <span className="font-semibold text-gray-900">
                  {formatMoney(walletTotal, currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-gray-600">
                  <span className="h-3 w-1 rounded bg-gray-950" />
                  Beneficiary allocations
                </span>
                <span className="font-semibold text-gray-900">
                  {formatMoney(beneficiaryTotal, currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-gray-600">
                  <span className="h-3 w-1 rounded bg-gray-300" />
                  Remaining
                </span>
                <span className="font-semibold text-gray-900">
                  {formatMoney(remaining, currency)}
                </span>
              </div>
            </div>
          </>
        ) : (
          <p className="py-14 text-center text-xs text-gray-500">
            Your salary partition will appear after your first split run.
          </p>
        )}
      </div>
    </section>
  )
}

export default SalaryAllocation
