import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Bell,
  Search,
  UserRound,
  LogOut,
  ChevronDown,
  Home,
  History,
  CreditCard,
  GitFork,
} from 'lucide-react'
import { getCurrentUser, logoutUser } from '../services/api'
import { PaysplitLogo } from '../components/PaysplitLogo'

const navigationItems = [
  { name: 'Dashboard', mobileName: 'Home', path: '/dashboard', icon: Home },
  { name: 'Transactions', mobileName: 'History', path: '/transactions', icon: History },
  { name: 'Destinations', mobileName: 'Destination', path: '/wallets', icon: CreditCard },
  { name: 'Split Rules', mobileName: 'Split Rules', path: '/split-rules', icon: GitFork },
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

  const firstName = displayName.trim().split(/\s+/)[0]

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
    <>
      <header className="sticky top-0 z-40 border-b border-[#EFEFEF] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <NavLink
            to="/dashboard"
            className="flex shrink-0 items-center gap-2.5"
          >
            <PaysplitLogo className="h-7 w-7 text-[#0088FF]" slashColor="#FFFFFF" />
            <span className="text-lg font-bold tracking-tight text-[#000000]">
              PaySplit
            </span>
          </NavLink>

          {/* Desktop Center Navigation */}
          <nav className="hidden h-full items-center justify-center gap-2 md:flex lg:gap-4">
            {navigationItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `relative flex h-full shrink-0 items-center px-3 text-xs font-medium transition-colors lg:px-4 lg:text-sm ${
                    isActive
                      ? 'font-semibold text-[#000000]'
                      : 'text-[#767676] hover:text-[#111827]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.name}</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-[3px] rounded-t-full bg-[#0088FF]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Actions & Profile */}
          <div className="relative flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              aria-label="Search"
              onClick={() => navigate('/transactions')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EFEFEF] bg-[#FBFBFB] text-[#414141] transition hover:border-[#D4D4D8] hover:bg-[#F2F2F2]"
            >
              <Search size={16} />
            </button>

            <button
              type="button"
              aria-label="Notifications"
              onClick={() => navigate('/settings')}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#EFEFEF] bg-[#FBFBFB] text-[#414141] transition hover:border-[#D4D4D8] hover:bg-[#F2F2F2]"
            >
              <Bell size={16} />
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              className="flex items-center gap-2 rounded-full border border-[#EFEFEF] bg-[#FBFBFB] py-1 pl-1.5 pr-2.5 transition hover:border-[#D4D4D8] hover:bg-[#F2F2F2]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0088FF] text-xs font-semibold text-white">
                {initials || <UserRound size={14} />}
              </span>
              <span className="hidden max-w-24 truncate text-xs font-semibold text-[#111827] sm:block">
                {firstName}
              </span>
              <ChevronDown
                size={14}
                className={`text-[#767676] transition-transform ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close profile menu"
                  onClick={() => setProfileOpen(false)}
                  className="fixed inset-0 z-40 cursor-default"
                />

                <div className="absolute right-0 top-12 z-50 w-60 rounded-2xl border border-[#EFEFEF] bg-white p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.1)]">
                  <div className="border-b border-[#F2F2F2] pb-3">
                    <p className="truncate text-sm font-bold text-[#000000]">
                      {displayName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#767676]">
                      {user?.email || ''}
                    </p>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        navigate('/settings')
                      }}
                      className="w-full rounded-xl bg-[#0088FF] px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-[#007CE8]"
                    >
                      View Profile
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#EFEFEF] px-3 py-2 text-xs font-semibold text-[#FF3830] transition hover:bg-[#FF3830]/10"
                    >
                      <LogOut size={14} />
                      Log Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-full border border-[#EFEFEF] bg-white/95 px-2 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.1)] backdrop-blur-md md:hidden"
      >
        {navigationItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[10px] transition-all ${
                  isActive
                    ? 'bg-[#0088FF]/10 font-semibold text-[#0088FF]'
                    : 'font-medium text-[#555555] hover:text-[#000000]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={17}
                    strokeWidth={2}
                    className={isActive ? 'text-[#0088FF]' : 'text-[#414141]'}
                  />
                  <span className="truncate">{item.mobileName}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </nav>
    </>
  )
}

export default Navbar