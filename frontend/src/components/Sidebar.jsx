
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  SlidersHorizontal,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Settings,
} from 'lucide-react'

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
    <aside className="flex h-screen w-64 flex-col border-r border-gray-200 bg-white px-5 py-6">
      {/* Logo */}
      <div className="mb-10">
        <h1 className="text-2xl font-bold text-gray-900">
          PaySplit
        </h1>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-2">
        {navigationItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}

export default Sidebar
