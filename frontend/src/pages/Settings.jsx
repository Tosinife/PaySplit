
import { useEffect, useState } from 'react'
import { getCurrentUser } from '../services/api'

function Settings() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('Push Notifications')

  useEffect(() => {
    let active = true

    async function loadProfile() {
      try {
        const data = await getCurrentUser()
        if (active) setUser(data)
      } catch (error) {
        console.error('Unable to load profile:', error)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [])

  const firstName =
    user?.first_name ||
    user?.full_name?.split(' ')[0] ||
    ''

  const lastName =
    user?.last_name ||
    (user?.full_name ? user.full_name.split(' ').slice(1).join(' ') : '')

  const inputClass =
    'mt-2 h-12 w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-gray-700 outline-none'

  const labelClass = 'block text-sm font-medium text-gray-700'

  const notificationTabs = [
    'Push Notifications',
    'SMS Alerts',
    'Email Notifications',
  ]

  const notificationItems = [
    'Salary payment notifications',
    'Split allocation notifications',
    'Wallet activity notifications',
    'Security alerts',
  ]

  return (
    <div className="min-h-screen bg-[#F8F9FB] px-4 py-7 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-6">

        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            My Profile
          </h1>
        </div>

        {/* Personal Information */}
        <section className="rounded-xl border border-gray-100 bg-white p-5 sm:p-7">
          <h2 className="mb-5 text-base font-semibold text-gray-900">
            Personal Information
          </h2>

          <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
            <label className={labelClass}>
              First name
              <input
                className={inputClass}
                value={loading ? 'Loading...' : firstName}
                placeholder="—"
                readOnly
              />
            </label>

            <label className={labelClass}>
              Last name
              <input
                className={inputClass}
                value={loading ? 'Loading...' : lastName}
                placeholder="—"
                readOnly
              />
            </label>

            <label className={labelClass}>
              Email address
              <input
                className={inputClass}
                value={loading ? 'Loading...' : user?.email || ''}
                placeholder="—"
                readOnly
              />
            </label>

            <label className={labelClass}>
              Phone Number
              <input
                className={inputClass}
                value={user?.phone_number || ''}
                placeholder="—"
                readOnly
              />
            </label>
          </div>
        </section>

        {/* Salary Income Source */}
        <section className="rounded-xl border border-gray-100 bg-white p-5 sm:p-7">
          <h2 className="mb-5 text-base font-semibold text-gray-900">
            Salary Income Source
          </h2>

          <div className="space-y-4">
            <label className={labelClass}>
              Employer
              <input
                className={inputClass}
                value={user?.employer || ''}
                placeholder="—"
                readOnly
              />
            </label>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <label className={labelClass}>
                Monthly Salary Amount
                <div className="mt-2 flex h-12 overflow-hidden rounded-lg border border-gray-200">
                  <span className="flex items-center border-r border-gray-200 bg-gray-50 px-4 text-sm text-gray-600">
                    NGN ₦
                  </span>
                  <input
                    className="min-w-0 flex-1 bg-white px-4 text-sm text-gray-700 outline-none"
                    value={user?.monthly_salary ?? ''}
                    placeholder="—"
                    readOnly
                  />
                </div>
              </label>

              <label className={labelClass}>
                Expected Payday: Day of Month
                <input
                  className={inputClass}
                  value={user?.expected_payday ?? ''}
                  placeholder="—"
                  readOnly
                />
              </label>
            </div>
          </div>
        </section>

        {/* Notifications */}
        <section className="rounded-xl border border-gray-100 bg-white p-5 sm:p-7">
          <h2 className="mb-5 text-base font-semibold text-gray-900">
            Notifications
          </h2>

          <div className="mb-5 flex flex-wrap gap-2 rounded-lg bg-gray-50 p-1">
            {notificationTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-md px-3 py-2 text-xs font-medium transition ${
                  activeTab === tab
                    ? 'bg-sky-50 text-sky-600'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {notificationItems.map((item, index) => (
              <div
                key={item}
                className="flex min-h-5 items-center justify-between gap-4"
              >
                <span className="text-sm font-medium text-gray-700">
                  {item}
                </span>

                <span
                  role="img"
                  aria-label={index === 3 ? 'Off' : 'On'}
                  className={`relative inline-flex h-5 w-10 shrink-0 rounded-full ${
                    index === 3 ? 'bg-gray-200' : 'bg-sky-600'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm ${
                      index === 3 ? 'left-0.5' : 'right-0.5'
                    }`}
                  />
                </span>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs text-gray-400">
            Notification preferences are currently displayed as a preview.
          </p>
        </section>

        {/* Security */}
        <section className="rounded-xl border border-gray-100 bg-white p-5 sm:p-7">
          <h2 className="mb-5 text-base font-semibold text-gray-900">
            Security
          </h2>

          <div className="flex flex-col justify-between gap-4 rounded-lg border border-gray-100 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-gray-800">
                Password
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Last updated information unavailable
              </p>
            </div>

            <button
              type="button"
              disabled
              className="rounded-lg border border-sky-300 px-5 py-2.5 text-sm font-medium text-sky-600 opacity-60"
            >
              Change password
            </button>
          </div>
        </section>

      </div>
    </div>
  )
}

export default Settings
