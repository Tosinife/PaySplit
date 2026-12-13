import { useState } from 'react'
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Settings,
  Bell,
  Search,
  ChevronDown,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  UserCircle,
} from 'lucide-react'
import { PaysplitLogo } from '../components/PaysplitLogo'

const navigation = [
  {
    name: 'Overview',
    path: '/admin',
    icon: LayoutDashboard,
    end: true,
  },
  {
    name: 'Manage Users',
    path: '/admin/users',
    icon: Users,
  },
]

function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const navigate = useNavigate()

  function handleSignOut() {
    localStorage.clear()
    sessionStorage.clear()

    setProfileOpen(false)
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#111827]">
      <header className="sticky top-0 z-40 border-b border-[#EFEFEF] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

          {/* Logo */}
          <Link
            to="/admin"
            className="flex shrink-0 items-center gap-2.5"
            onClick={() => setMenuOpen(false)}
          >
            <PaysplitLogo className="h-7 w-7 text-[#0088FF]" slashColor="#FFFFFF" />

            <span className="text-lg font-bold tracking-tight text-[#000000]">
              PaySplit
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden h-full items-center gap-6 md:flex lg:gap-8">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex h-full items-center text-xs font-medium transition-colors lg:text-sm ${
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
                      <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[#0088FF]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}

            <span
              title="Admin settings page coming next"
              className="flex h-full cursor-not-allowed items-center gap-1.5 text-xs font-medium text-[#767676]/50 lg:text-sm"
            >
              <Settings size={15} />
              <span>Settings</span>
            </span>
          </nav>

          {/* Header actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              title="Search is not available yet"
              disabled
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#EFEFEF] bg-[#FBFBFB] text-[#767676]/50 sm:flex"
            >
              <Search size={16} />
            </button>

            <button
              type="button"
              title="Notifications are not available yet"
              disabled
              className="relative hidden h-9 w-9 items-center justify-center rounded-full border border-[#EFEFEF] bg-[#FBFBFB] text-[#767676]/50 sm:flex"
            >
              <Bell size={16} />
            </button>

            {/* Profile menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-full border border-[#EFEFEF] bg-[#FBFBFB] py-1 pl-1.5 pr-2.5 transition hover:border-[#D4D4D8] hover:bg-[#F2F2F2]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0088FF]/12 text-[#0088FF]">
                  <ShieldCheck size={16} />
                </span>

                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold text-[#111827]">
                    Administrator
                  </span>
                  <span className="block text-[10px] text-[#767676]">
                    Admin Portal
                  </span>
                </span>

                <ChevronDown
                  size={14}
                  className={`hidden text-[#767676] transition-transform sm:block ${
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
                      <div className="flex items-center gap-2.5">
                        <UserCircle size={20} className="text-[#0088FF]" />
                        <div>
                          <p className="text-sm font-bold text-[#000000]">
                            Administrator
                          </p>
                          <p className="text-xs text-[#767676]">
                            PaySplit Admin
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#EFEFEF] px-3 py-2 text-xs font-semibold text-[#FF3830] transition hover:bg-[#FF3830]/10"
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Toggle navigation"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EFEFEF] bg-[#FBFBFB] text-[#414141] transition hover:bg-[#F2F2F2] md:hidden"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        {menuOpen && (
          <nav className="border-t border-[#EFEFEF] bg-white px-4 py-3 md:hidden">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `mb-1 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#0088FF]/10 font-semibold text-[#0088FF]'
                      : 'text-[#555555] hover:bg-[#F7F7F7] hover:text-[#111827]'
                  }`
                }
              >
                <item.icon size={18} />
                <span>{item.name}</span>
              </NavLink>
            ))}

            <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#767676]/50">
              <Settings size={18} />
              <span>Settings (coming next)</span>
            </div>
          </nav>
        )}
      </header>

      {/* Page content */}
      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout