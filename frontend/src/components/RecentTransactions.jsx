import { Link } from 'react-router-dom'

const transactions = []

function RecentTransactions() {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Transactions
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            A summary of your latest transactions.
          </p>
        </div>

        <Link
            to="/transactions"
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
            View all
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="flex h-32 items-center justify-center rounded-lg bg-gray-50">
          <p className="text-sm text-gray-400">
            No transactions available yet
          </p>
        </div>
      ) : (
        <div>
          {/* Transaction rows will be displayed here */}
        </div>
      )}
    </section>
  )
}

export default RecentTransactions