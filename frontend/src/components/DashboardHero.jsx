
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

function DashboardHero() {
  return (
    <section className="flex min-h-[220px] flex-col justify-between gap-6 bg-[#050B10] px-6 py-8 text-white md:flex-row md:items-end md:px-8">
      <div>
        <p className="mb-3 text-sm text-sky-400">
          YOUR FINANCIAL OVERVIEW
        </p>

        <h1 className="text-3xl font-semibold">
          Welcome to PaySplit
        </h1>

        <p className="mt-3 max-w-md text-sm leading-6 text-gray-400">
          Your salary, your goals, your allocations — all in one place.
        </p>
      </div>

      <Link
        to="/wallets"
        className="flex w-fit items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-sky-700"
      >
        <Plus size={17} />
        Create Wallet
      </Link>
    </section>
  )
}

export default DashboardHero
