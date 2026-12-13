import { Link } from 'react-router-dom'

const transactions = []

function RecentTransactions() {
  return (
    <section className="rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#111827] sm:text-lg">
            Recent Transactions
          </h2>

          <p className="mt-1 text-xs text-[#767676] sm:text-sm">
            A summary of your latest transactions.
          </p>
        </div>

        <Link
          to="/transactions"
          className="text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1] hover:underline sm:text-sm"
        >
          View all
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="flex h-32 items-center justify-center rounded-xl border border-[#EFEFEF] bg-[#FBFBFB]">
          <p className="text-xs font-medium text-[#767676] sm:text-sm">
            No transactions available yet
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F5F5F5]">
          {/* Transaction rows will be displayed here */}
        </div>
      )}
    </section>
  )
}

export default RecentTransactions