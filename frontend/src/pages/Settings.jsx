
import { useEffect, useState } from 'react'
import {
  getCurrentUser,
  updateCurrentUser,
  getNotificationPreferences,
  updateNotificationPreferences,
  changePassword,
} from '../services/api'

const defaultNotifications = {
  push_notifications: true,
  sms_alerts: true,
  email_notifications: true,
  salary_payment_notifications: true,
  split_allocation_notifications: true,
  wallet_activity_notifications: true,
  security_alerts: true,
}

const notificationItems = [
  {
    key: 'push_notifications',
    label: 'Push Notifications',
    description: 'Receive notifications on your device.',
  },
  {
    key: 'sms_alerts',
    label: 'SMS Alerts',
    description: 'Receive important updates through SMS.',
  },
  {
    key: 'email_notifications',
    label: 'Email Notifications',
    description: 'Receive account updates through email.',
  },
  {
    key: 'salary_payment_notifications',
    label: 'Salary payment notifications',
    description: 'Get notified when your salary is received.',
  },
  {
    key: 'split_allocation_notifications',
    label: 'Split allocation notifications',
    description: 'Get notified when your salary is allocated.',
  },
  {
    key: 'wallet_activity_notifications',
    label: 'Wallet activity notifications',
    description: 'Get updates about activity in your wallets.',
  },
  {
    key: 'security_alerts',
    label: 'Security alerts',
    description: 'Receive important security notifications.',
  },
]

function Settings() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [notifications, setNotifications] = useState(defaultNotifications)
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [notificationSaving, setNotificationSaving] = useState(false)
  const [notificationError, setNotificationError] = useState('')
  const [notificationNotice, setNotificationNotice] = useState('')

  // Password states
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordNotice, setPasswordNotice] = useState('')

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    employer: '',
    monthly_salary: '',
    expected_payday: '',
  })

  function profileToForm(data) {
    return {
      first_name: data.first_name || '',
      last_name: data.last_name || '',
      phone_number: data.phone_number || '',
      employer: data.employer || '',
      monthly_salary: data.monthly_salary ?? '',
      expected_payday: data.expected_payday ?? '',
    }
  }

  async function loadProfile() {
    try {
      setError('')
      const data = await getCurrentUser()
      setUser(data)
      setForm(profileToForm(data))
    } catch (err) {
      setError(err.message || 'Unable to load your profile.')
    } finally {
      setLoading(false)
    }
  }

  async function loadNotifications() {
    try {
      setNotificationError('')

      const data = await getNotificationPreferences()

      setNotifications({
        ...defaultNotifications,
        ...data.preferences,
      })
    } catch (err) {
      setNotificationError(
        err.message || 'Unable to load notification preferences.'
      )
    } finally {
      setNotificationsLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
    loadNotifications()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function startEditing() {
    setNotice('')
    setError('')
    setForm(profileToForm(user || {}))
    setEditing(true)
  }

  function cancelEditing() {
    setEditing(false)
    setError('')
    setForm(profileToForm(user || {}))
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError('Please enter both your first name and last name.')
      return
    }

    if (
      form.phone_number.trim() &&
      form.phone_number.trim().length < 7
    ) {
      setError('Please enter a valid phone number.')
      return
    }

    const salary =
      form.monthly_salary === '' ? null : Number(form.monthly_salary)

    const payday =
      form.expected_payday === '' ? null : Number(form.expected_payday)

    if (salary !== null && (!Number.isFinite(salary) || salary < 0)) {
      setError('Please enter a valid monthly salary.')
      return
    }

    if (
      payday !== null &&
      (!Number.isInteger(payday) || payday < 1 || payday > 31)
    ) {
      setError('Expected payday must be between 1 and 31.')
      return
    }

    try {
      setSaving(true)

      const updated = await updateCurrentUser({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone_number: form.phone_number.trim(),
        employer: form.employer.trim(),
        monthly_salary: salary,
        expected_payday: payday,
      })

      setUser(updated)
      setForm(profileToForm(updated))
      setEditing(false)
      setNotice('Your profile has been updated successfully.')
    } catch (err) {
      setError(err.message || 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  async function handleNotificationToggle(key) {
    if (notificationSaving || notificationsLoading) return

    const previousValue = notifications[key]
    const newValue = !previousValue

    setNotificationError('')
    setNotificationNotice('')

    setNotifications((current) => ({
      ...current,
      [key]: newValue,
    }))

    try {
      setNotificationSaving(true)

      const response = await updateNotificationPreferences({
        [key]: newValue,
      })

      setNotifications({
        ...defaultNotifications,
        ...response.preferences,
      })

      setNotificationNotice('Notification preference saved.')
    } catch (err) {
      setNotifications((current) => ({
        ...current,
        [key]: previousValue,
      }))

      setNotificationError(
        err.message || 'Could not save this notification preference.'
      )
    } finally {
      setNotificationSaving(false)
    }
  }

  function handlePasswordChange(event) {
    const { name, value } = event.target

    setPasswordForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function cancelPasswordChange() {
    setShowPasswordForm(false)
    setPasswordError('')
    setPasswordNotice('')

    setPasswordForm({
      current_password: '',
      new_password: '',
      confirm_password: '',
    })
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()

    setPasswordError('')
    setPasswordNotice('')

    if (
      !passwordForm.current_password ||
      !passwordForm.new_password ||
      !passwordForm.confirm_password
    ) {
      setPasswordError('Please complete all password fields.')
      return
    }

    if (passwordForm.new_password.length < 8) {
      setPasswordError('Your new password must contain at least 8 characters.')
      return
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError('Your new passwords do not match.')
      return
    }

    if (passwordForm.current_password === passwordForm.new_password) {
      setPasswordError('Your new password must be different from your current password.')
      return
    }

    try {
      setPasswordSaving(true)

      const response = await changePassword(
        passwordForm.current_password,
        passwordForm.new_password
      )

      setPasswordNotice(
        response.message || 'Your password has been changed successfully.'
      )

      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      })

      setShowPasswordForm(false)
    } catch (err) {
      setPasswordError(
        err.message || 'Could not change your password. Please try again.'
      )
    } finally {
      setPasswordSaving(false)
    }
  }

  const inputClass =
    'mt-2 h-12 w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-gray-700 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 read-only:bg-gray-50 read-only:text-gray-500'

  const labelClass = 'block text-sm font-medium text-gray-700'

  return (
    <div className="min-h-screen bg-[#F8F9FB] px-4 py-7 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Page heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              My Profile
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your personal and salary information.
            </p>
          </div>

          {!loading && !editing && (
            <button
              type="button"
              onClick={startEditing}
              className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Edit Profile
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">
            Loading your profile...
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">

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
                    name="first_name"
                    value={form.first_name}
                    onChange={handleChange}
                    placeholder="First name"
                    readOnly={!editing}
                  />
                </label>

                <label className={labelClass}>
                  Last name
                  <input
                    className={inputClass}
                    name="last_name"
                    value={form.last_name}
                    onChange={handleChange}
                    placeholder="Last name"
                    readOnly={!editing}
                  />
                </label>

                <label className={labelClass}>
                  Email address
                  <input
                    className={inputClass}
                    value={user?.email || ''}
                    placeholder="Email address"
                    readOnly
                  />
                  <span className="mt-1 block text-xs text-gray-400">
                    Email changes require a separate confirmation process.
                  </span>
                </label>

                <label className={labelClass}>
                  Phone Number
                  <input
                    className={inputClass}
                    name="phone_number"
                    value={form.phone_number}
                    onChange={handleChange}
                    placeholder="Phone number"
                    readOnly={!editing}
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
                    name="employer"
                    value={form.employer}
                    onChange={handleChange}
                    placeholder="Employer name"
                    readOnly={!editing}
                  />
                </label>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <label className={labelClass}>
                    Monthly Salary Amount
                    <div className="mt-2 flex h-12 overflow-hidden rounded-lg border border-gray-200 focus-within:border-sky-500">
                      <span className="flex items-center border-r border-gray-200 bg-gray-50 px-4 text-sm text-gray-600">
                        NGN ₦
                      </span>

                      <input
                        className="min-w-0 flex-1 bg-white px-4 text-sm text-gray-700 outline-none read-only:bg-gray-50"
                        type="number"
                        min="0"
                        step="0.01"
                        name="monthly_salary"
                        value={form.monthly_salary}
                        onChange={handleChange}
                        placeholder="Enter monthly salary"
                        readOnly={!editing}
                      />
                    </div>
                  </label>

                  <label className={labelClass}>
                    Expected Payday: Day of Month
                    <input
                      className={inputClass}
                      type="number"
                      min="1"
                      max="31"
                      name="expected_payday"
                      value={form.expected_payday}
                      onChange={handleChange}
                      placeholder="e.g. 25"
                      readOnly={!editing}
                    />
                  </label>
                </div>
              </div>
            </section>

            {editing && (
              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>
        )}

        {/* Notifications */}
        <section className="rounded-xl border border-gray-100 bg-white p-5 sm:p-7">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-gray-900">
              Notifications
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Choose which notifications you want to receive.
            </p>
          </div>

          {notificationError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {notificationError}
            </div>
          )}

          {notificationNotice && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {notificationNotice}
            </div>
          )}

          {notificationsLoading ? (
            <p className="py-4 text-sm text-gray-500">
              Loading notification preferences...
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {notificationItems.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(notifications[item.key])}
                    aria-label={item.label}
                    disabled={notificationSaving}
                    onClick={() => handleNotificationToggle(item.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-wait disabled:opacity-60 ${
                      notifications[item.key]
                        ? 'bg-sky-600'
                        : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        notifications[item.key]
                          ? 'translate-x-5'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          <p className="mt-4 text-xs text-gray-400">
            Your notification preferences are saved automatically.
          </p>
        </section>

        {/* Security */}
        <section className="rounded-xl border border-gray-100 bg-white p-5 sm:p-7">
          <h2 className="mb-5 text-base font-semibold text-gray-900">
            Security
          </h2>

          {passwordError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {passwordError}
            </div>
          )}

          {passwordNotice && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {passwordNotice}
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 rounded-lg border border-gray-100 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-gray-800">
                Password
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Keep your account secure by updating your password regularly.
              </p>
            </div>

            {!showPasswordForm && (
              <button
                type="button"
                onClick={() => {
                  setPasswordError('')
                  setPasswordNotice('')
                  setShowPasswordForm(true)
                }}
                className="rounded-lg border border-sky-300 px-5 py-2.5 text-sm font-medium text-sky-600 hover:bg-sky-50"
              >
                Change password
              </button>
            )}
          </div>

          {showPasswordForm && (
            <form
              onSubmit={handlePasswordSubmit}
              className="mt-5 rounded-lg border border-gray-100 bg-gray-50 p-4 sm:p-5"
            >
              <h3 className="mb-4 text-sm font-semibold text-gray-800">
                Update your password
              </h3>

              <div className="space-y-4">
                <label className={labelClass}>
                  Current password
                  <input
                    className={inputClass}
                    type="password"
                    name="current_password"
                    value={passwordForm.current_password}
                    onChange={handlePasswordChange}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    required
                  />
                </label>

                <label className={labelClass}>
                  New password
                  <input
                    className={inputClass}
                    type="password"
                    name="new_password"
                    value={passwordForm.new_password}
                    onChange={handlePasswordChange}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                  <span className="mt-1 block text-xs text-gray-400">
                    Must contain at least 8 characters.
                  </span>
                </label>

                <label className={labelClass}>
                  Confirm new password
                  <input
                    className={inputClass}
                    type="password"
                    name="confirm_password"
                    value={passwordForm.confirm_password}
                    onChange={handlePasswordChange}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </label>
              </div>

              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={cancelPasswordChange}
                  disabled={passwordSaving}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-white disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="rounded-lg bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {passwordSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}
        </section>

      </div>
    </div>
  )
}

export default Settings
