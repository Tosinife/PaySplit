import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Download, Bell, ChevronRight } from 'lucide-react'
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
    <section className="relative isolate overflow-hidden bg-[#031727] px-4 py-7 text-white sm:px-6 sm:py-8 lg:px-8 lg:py-9">
      {/* Figma radial gradient glow */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_35%_115%,#175493_0%,#0F324A_40%,#031727_80%)]" />

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_minmax(260px,310px)_auto]">
        {/* Left: Greeting & Date */}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
            {greeting}, {userName}!
          </h1>
          <p className="mt-1.5 text-xs font-normal text-white/70 sm:text-sm">
            {today}
          </p>
        </div>

        {/* Center: Notification Card */}
        <div className="w-full rounded-2xl border border-white/15 bg-gradient-to-br from-[#0F324A]/85 to-[#031727]/95 p-4 shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur-md lg:mx-auto">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/90">
              <Bell size={13} className="text-white" />
              <span>Notification</span>
            </div>

            <Link
              to="/transactions"
              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#3397F5] transition hover:text-[#5FB2FF]"
            >
              <span>View</span>
              <ChevronRight size={12} />
            </Link>
          </div>

          <p className="text-xs leading-5 text-white/90">
            Welcome back to PaySplit. Your financial overview is ready.
          </p>
        </div>

        {/* Right: Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap lg:justify-end">
          <Link
            to="/transactions"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-white/40 hover:bg-white/10 sm:flex-initial"
          >
            <span>Export</span>
            <Download size={14} />
          </Link>

          <Link
            to="/split-rules"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0088FF] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.35)] transition hover:bg-[#007CE8] sm:flex-initial"
          >
            <Plus size={15} />
            <span>Create Rule</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default DashboardHero