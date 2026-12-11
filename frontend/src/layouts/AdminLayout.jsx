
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
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[76px] max-w-[1600px] items-center justify-between gap-5 px-5 sm:px-7 lg:px-10">

          {/* Logo */}
          <Link
            to="/admin"
            className="flex shrink-0 items-center gap-2.5"
            onClick={() => setMenuOpen(false)}
          >
            <div className="relative h-5 w-5 rounded-md bg-sky-600">
              <div className="absolute left-2 top-0 h-5 w-1 rotate-45 bg-white" />
            </div>

            <span className="text-xl font-bold tracking-tight text-[#172554]">
              PaySplit
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden h-full items-center gap-8 md:flex">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex h-full items-center text-sm font-medium transition ${
                    isActive
                      ? 'text-[#172554]'
                      : 'text-slate-500 hover:text-[#172554]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {item.name}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[#172554]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}

            <span
              title="Admin settings page coming next"
              className="flex h-full cursor-not-allowed items-center gap-2 text-sm font-medium text-slate-300"
            >
              <Settings size={16} />
              Settings
            </span>
          </nav>

          {/* Header actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <button
              type="button"
              title="Search is not available yet"
              disabled
              className="hidden rounded-full p-2 text-slate-400 sm:block"
            >
              <Search size={19} />
            </button>

            <button
              type="button"
              title="Notifications are not available yet"
              disabled
              className="relative hidden rounded-full p-2 text-slate-400 sm:block"
            >
              <Bell size={19} />
            </button>

            {/* Profile menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-full border border-slate-200 p-1.5 pr-3 transition hover:bg-slate-50"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-800">
                  <ShieldCheck size={19} />
                </span>

                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold text-slate-800">
                    Administrator
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    Admin Portal
                  </span>
                </span>

                <ChevronDown
                  size={15}
                  className={`hidden text-slate-400 transition sm:block ${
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

                  <div className="absolute right-0 top-full z-50 mt-3 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-3">
                      <div className="flex items-center gap-2">
                        <UserCircle size={20} className="text-slate-500" />
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            Administrator
                          </p>
                          <p className="text-xs text-slate-500">
                            PaySplit Admin
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut size={17} />
                      Sign Out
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
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        {menuOpen && (
          <nav className="border-t border-slate-100 bg-white px-5 py-3 md:hidden">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `mb-1 flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium ${
                    isActive
                      ? 'bg-blue-50 text-[#172554]'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`
                }
              >
                <item.icon size={18} />
                {item.name}
              </NavLink>
            ))}

            <div className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-slate-300">
              <Settings size={18} />
              Settings (coming next)
            </div>
          </nav>
        )}
      </header>

      {/* Page content */}
      <main className="mx-auto w-full max-w-[1600px] px-5 py-7 sm:px-7 lg:px-10 lg:py-9">
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout
