
import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Bell,
  Search,
  UserRound,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { getCurrentUser, logoutUser } from '../services/api'

const navigationItems = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Transactions', path: '/transactions' },
  { name: 'Destinations', path: '/wallets' },
  { name: 'Split Rules', path: '/split-rules' },
]

function Navbar() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    let active = true

    async function loadUser() {
      try {
        const response = await getCurrentUser()
        const profile = response.user || response.profile || response

        if (active) setUser(profile)
      } catch (error) {
        console.error('Could not load user:', error)
      }
    }

    loadUser()

    return () => {
      active = false
    }
  }, [])

  const displayName =
    user?.full_name ||
    user?.name ||
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
    user?.email?.split('@')[0] ||
    'My Account'

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  function handleLogout() {
    logoutUser()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#e9e5df] bg-[#fffdf9]">
      <div className="mx-auto flex min-h-[62px] max-w-[1600px] items-center justify-between gap-3 px-4 md:px-8">
        <NavLink
          to="/dashboard"
          className="flex shrink-0 items-center gap-2"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 text-xs font-bold text-white">
            P
          </span>
          <span className="text-sm font-bold text-[#25272c]">
            PaySplit
          </span>
        </NavLink>

        <nav className="flex h-[62px] min-w-0 items-center justify-center gap-1 overflow-x-auto">
          {navigationItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex h-full shrink-0 items-center border-b-2 px-2 text-[10px] transition md:px-4 md:text-xs ${
                  isActive
                    ? 'border-sky-500 font-semibold text-[#25272c]'
                    : 'border-transparent text-[#777982] hover:text-sky-600'
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="relative flex shrink-0 items-center gap-1 md:gap-3">
          <button
            type="button"
            aria-label="Search"
            onClick={() => navigate('/transactions')}
            className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
          >
            <Search size={16} />
          </button>

          <button
            type="button"
            aria-label="Notifications"
            onClick={() => navigate('/settings')}
            className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
          >
            <Bell size={16} />
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            className="flex items-center gap-1.5 rounded-full px-1.5 py-1 hover:bg-gray-100"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-[10px] font-semibold text-sky-700">
              {initials || <UserRound size={14} />}
            </span>
            <span className="hidden max-w-24 truncate text-[10px] font-medium text-gray-700 sm:block">
              {displayName}
            </span>
            <ChevronDown size={13} className="text-gray-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-gray-100 bg-white p-3 shadow-xl">
              <p className="truncate text-sm font-semibold text-gray-900">
                {displayName}
              </p>
              <p className="mb-3 truncate text-xs text-gray-500">
                {user?.email || ''}
              </p>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/settings')
                }}
                className="mb-1 w-full rounded-lg px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                View Profile
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut size={15} />
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
