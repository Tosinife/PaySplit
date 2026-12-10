
import { NavLink } from 'react-router-dom'
import { Bell, Search } from 'lucide-react'

const navigationItems = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Transactions', path: '/transactions' },
  { name: 'Destinations', path: '/wallets' },
  { name: 'Split Rules', path: '/split-rules' },
]

function Navbar() {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white px-5 md:px-8">
      <NavLink to="/dashboard" className="flex shrink-0 items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-600 text-white">
          <span className="text-sm font-bold">P</span>
        </div>
        <span className="text-base font-bold text-gray-900">PaySplit</span>
      </NavLink>

      <nav className="flex h-16 items-center gap-1 overflow-x-auto">
        {navigationItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex h-full shrink-0 items-center border-b-2 px-3 text-sm transition-colors ${
                isActive
                  ? 'border-sky-600 font-semibold text-gray-900'
                  : 'border-transparent text-gray-600 hover:text-sky-600'
              }`
            }
          >
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label="Search"
          className="rounded-full p-2 text-gray-600 hover:bg-gray-100"
        >
          <Search size={18} />
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="rounded-full p-2 text-gray-600 hover:bg-gray-100"
        >
          <Bell size={18} />
        </button>

        <div className="flex items-center gap-2 rounded-full border border-gray-200 px-3 py-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">
            P
          </div>
          <span className="hidden text-sm text-gray-700 sm:block">
            My Account
          </span>
        </div>
      </div>
    </header>
  )
}

export default Navbar
