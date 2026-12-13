import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  SlidersHorizontal,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Settings,
} from 'lucide-react'
import { PaysplitLogo } from '../components/PaysplitLogo'

const navigationItems = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Beneficiaries',
    path: '/beneficiaries',
    icon: Users,
  },
  {
    name: 'Split Rules',
    path: '/split-rules',
    icon: SlidersHorizontal,
  },
  {
    name: 'Transactions',
    path: '/transactions',
    icon: ArrowLeftRight,
  },
  {
    name: 'Analytics',
    path: '/analytics',
    icon: ChartNoAxesCombined,
  },
  {
    name: 'Settings',
    path: '/settings',
    icon: Settings,
  },
]

function Sidebar() {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-[#EFEFEF] bg-[#FBFBFB] px-5 py-6 lg:flex">
        {/* Logo */}
        <div className="mb-9 flex items-center gap-2.5 px-2">
          <PaysplitLogo className="h-7 w-7 text-[#0088FF]" slashColor="#FFFFFF" />
          <span className="text-xl font-bold tracking-tight text-[#000000]">
            PaySplit
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-1.5">
          {navigationItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#0088FF]/10 font-semibold text-[#0088FF]'
                      : 'text-[#555555] hover:bg-[#F2F2F2] hover:text-[#111827]'
                  }`
                }
              >
                <Icon size={19} strokeWidth={2} />
                <span>{item.name}</span>
              </NavLink>
            )
          })}
        </nav>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-2xl border border-[#EFEFEF] bg-white/95 px-2 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden"
      >
        {navigationItems.slice(0, 4).map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[11px] transition-all ${
                  isActive
                    ? 'bg-[#0088FF]/10 font-semibold text-[#0088FF]'
                    : 'text-[#767676] hover:text-[#111827]'
                }`
              }
            >
              <Icon size={18} strokeWidth={2} />
              <span className="truncate">{item.name}</span>
            </NavLink>
          )
        })}
      </nav>
    </>
  )
}

export default Sidebar