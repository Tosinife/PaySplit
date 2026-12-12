
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Download, Bell, ArrowRight } from 'lucide-react'
import { getCurrentUser } from '../services/api'

function DashboardHero() {
  const [userName, setUserName] = useState('there')

  useEffect(() => {
    let active = true

    async function loadUser() {
      try {
        const response = await getCurrentUser()
        const profile = response.user || response.profile || response

        const name =
          profile.full_name ||
          profile.name ||
          [profile.first_name, profile.last_name]
            .filter(Boolean)
            .join(' ') ||
          profile.email?.split('@')[0]

        if (active && name) {
          setUserName(name.trim().split(/\s+/)[0])
        }
      } catch (error) {
        console.error('Could not load dashboard user:', error)
      }
    }

    loadUser()

    return () => {
      active = false
    }
  }, [])

  const hour = new Date().getHours()
  const greeting =
    hour < 12
      ? 'Good Morning'
      : hour < 17
        ? 'Good Afternoon'
        : 'Good Evening'

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <section className="relative isolate grid min-h-[190px] grid-cols-1 items-center gap-6 overflow-hidden bg-[#06121c] px-5 py-7 text-white sm:px-8 lg:grid-cols-[1fr_1fr_auto] lg:px-10">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_35%_100%,rgba(0,103,150,0.38),transparent_65%)]" />

      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {greeting}, {userName}!
        </h1>
        <p className="mt-2 text-xs text-gray-300">
          {today}
        </p>
      </div>

      <div className="mx-auto w-full max-w-[260px] rounded-xl border border-white/10 bg-[#07101a]/90 p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] font-medium text-white">
            <Bell size={13} />
            Notification
          </div>

          <Link
            to="/transactions"
            className="flex items-center gap-1 text-[10px] text-sky-300 hover:text-sky-200"
          >
            View <ArrowRight size={11} />
          </Link>
        </div>

        <p className="text-xs leading-5 text-gray-200">
          Welcome back to PaySplit. Your financial overview is ready.
        </p>
      </div>

      <div className="flex items-center gap-2 lg:justify-end">
        <Link
          to="/transactions"
          className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-[11px] font-medium text-white transition hover:bg-white/10"
        >
          Export <Download size={13} />
        </Link>

        <Link
          to="/split-rules"
          className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-sky-600"
        >
          <Plus size={14} />
          Create Rule
        </Link>
      </div>
    </section>
  )
}

export default DashboardHero
