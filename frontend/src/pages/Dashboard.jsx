
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChartNoAxesCombined, ArrowRight } from 'lucide-react'

import DashboardHero from '../components/DashboardHero'
import FinancialOverview from '../components/FinancialOverview'
import SalaryAllocation from '../components/SalaryAllocation'
import RecentActivityWallets from '../components/RecentActivityWallets'

import {
  getWallets,
  getSalaryAccount,
  getSplitRules,
  getSplitHistory,
} from '../services/api'

function Dashboard() {
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [walletData, salaryData, ruleData, historyData] =
          await Promise.all([
            getWallets(),
            getSalaryAccount(),
            getSplitRules(),
            getSplitHistory(),
          ])

        setDashboardData({
          wallets: walletData.wallets || [],
          salaryAccount: salaryData,
          rules: ruleData.rules || [],
          runs: historyData.runs || [],
        })
      } catch (err) {
        setError(err.message || 'Could not load your dashboard.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  if (loading) {
    return (
      <p className="p-8 text-gray-500">
        Loading your dashboard...
      </p>
    )
  }

  if (error) {
    return (
      <div className="p-8">
        <p className="text-red-600">{error}</p>
        <p className="mt-2 text-sm text-gray-500">
          Check that you're logged in and the backend is running.
        </p>
      </div>
    )
  }

  return (
    <div>
      <DashboardHero />

      <FinancialOverview data={dashboardData} />

      <SalaryAllocation data={dashboardData} />

      {/* Link to the separate Analytics screen */}
      <div className="mx-4 my-5 flex justify-end sm:mx-6 lg:mx-8">
        <Link
          to="/analytics"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 hover:text-blue-900"
        >
          <ChartNoAxesCombined size={18} />
          View detailed analytics
          <ArrowRight size={16} />
        </Link>
      </div>

      <RecentActivityWallets data={dashboardData} />
    </div>
  )
}

export default Dashboard
