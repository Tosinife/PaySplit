
import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Bell,
  Search,
  ChevronDown,
  UserRound,
  LogOut,
  X,
  CheckCircle2,
  ShieldCheck,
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
        const data = await getCurrentUser()
        if (active) setUser(data)
      } catch {
        if (active) setUser(null)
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
    'My Account'

  const initials =
    displayName === 'My Account'
      ? ''
      : displayName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join('')

  function handleLogout() {
    setProfileOpen(false)
    logoutUser()
    navigate('/login', { replace: true })
  }

  function handleViewProfile() {
    setProfileOpen(false)
    navigate('/settings')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white">
      <div className="flex min-h-16 items-center justify-between gap-3 px-4 md:px-8">
        <NavLink
          to="/dashboard"
          className="flex shrink-0 items-center gap-2"
        >
          <div className="relative h-5 w-5 rounded-md bg-sky-600">
            <div className="absolute left-2 top-0 h-5 w-1 rotate-45 bg-white" />
          </div>

          <span className="text-base font-bold text-gray-900">
            PaySplit
          </span>
        </NavLink>

        <nav className="hidden h-16 items-center gap-1 md:flex">
          {navigationItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex h-full shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm transition-colors ${
                  isActive
                    ? 'border-sky-600 font-semibold text-gray-900'
                    : 'border-transparent text-gray-500 hover:text-sky-600'
                }`
              }
            >
              {item.icon && <item.icon size={15} />}
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Search"
            className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
          >
            <Search size={18} />
          </button>

          <button
            type="button"
            aria-label="Notifications"
            className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
          >
            <Bell size={18} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
              className="flex items-center gap-2 rounded-full border border-gray-200 py-1.5 pl-2 pr-3 transition hover:bg-gray-50"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">
                {initials || <UserRound size={16} />}
              </span>

              <span className="hidden max-w-28 truncate text-sm font-medium text-gray-700 sm:block">
                {displayName}
              </span>

              <ChevronDown size={15} className="text-gray-400" />
            </button>

            {profileOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close profile menu"
                  onClick={() => setProfileOpen(false)}
                  className="fixed inset-0 z-40 cursor-default"
                />

                <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 font-bold text-sky-700">
                        {initials || <UserRound size={18} />}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {user?.email || 'Customer account'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setProfileOpen(false)}
                      aria-label="Close menu"
                      className="rounded-md p-1 text-gray-400 hover:bg-gray-100"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="space-y-3 px-4 py-4">
                    {user?.phone_number && (
                      <div>
                        <p className="text-xs text-gray-400">
                          Phone Number
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-800">
                          {user.phone_number}
                          {user?.phone_verified && (
                            <CheckCircle2
                              size={15}
                              className="text-green-500"
                            />
                          )}
                        </p>
                      </div>
                    )}

                    {user?.account_number && (
                      <div>
                        <p className="text-xs text-gray-400">
                          Account Number
                        </p>
                        <p className="mt-1 text-sm font-medium text-gray-800">
                          {user.account_number}
                        </p>
                      </div>
                    )}

                    {user?.bank_name && (
                      <div>
                        <p className="text-xs text-gray-400">
                          Bank
                        </p>
                        <p className="mt-1 text-sm font-medium text-gray-800">
                          {user.bank_name}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-gray-100 p-3">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
                    >
                      <LogOut size={16} />
                      Log Out
                    </button>

                    <button
                      type="button"
                      onClick={handleViewProfile}
                      className="flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-sky-700"
                    >
                      <UserRound size={16} />
                      View Profile
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-gray-100 px-3 md:hidden">
        {navigationItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium ${
                isActive
                  ? 'border-sky-600 text-sky-700'
                  : 'border-transparent text-gray-500'
              }`
            }
          >
            {item.icon && <item.icon size={14} />}
            {item.name}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

export default Navbar
