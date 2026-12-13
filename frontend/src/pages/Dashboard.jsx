import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChartNoAxesCombined, ArrowRight, LoaderCircle, AlertCircle } from 'lucide-react'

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
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-3 bg-[#F7F7F7] px-4">
        <LoaderCircle size={30} className="animate-spin text-[#0088FF]" />
        <p className="text-sm font-medium text-[#767676]">
          Loading your dashboard...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#FF3830]/20 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF3830]/10 text-[#FF3830]">
              <AlertCircle size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#C9211A]">{error}</p>
              <p className="mt-1 text-xs leading-5 text-[#767676]">
                Check that you're logged in and the backend is running.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7]">
      <DashboardHero />

      <div className="mx-auto max-w-[1600px]">
        <FinancialOverview data={dashboardData} />

        <SalaryAllocation data={dashboardData} />

        {/* Link to the separate Analytics screen */}
        <div className="mx-4 my-4 flex justify-end sm:mx-6 lg:mx-8">
          <Link
            to="/analytics"
            className="inline-flex items-center gap-2 rounded-xl border border-[#EFEFEF] bg-white px-4 py-2 text-xs font-semibold text-[#0088FF] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-[#0088FF]/30 hover:bg-[#0088FF]/5"
          >
            <ChartNoAxesCombined size={16} />
            <span>View detailed analytics</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <RecentActivityWallets data={dashboardData} />
      </div>
    </div>
  )
}

export default Dashboard