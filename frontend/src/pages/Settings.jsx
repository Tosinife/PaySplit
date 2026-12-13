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
    'mt-2 h-12 w-full rounded-xl border border-[#EFEFEF] bg-white px-4 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:ring-2 focus:ring-[#0088FF]/15 read-only:bg-[#FBFBFB] read-only:text-[#767676]'

  const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-[#414141]'

  return (
    <div className="min-h-screen bg-[#F7F7F7] px-4 py-7 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* Page heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
              My Profile
            </h1>
            <p className="mt-1 text-xs text-[#767676] sm:text-sm">
              Manage your personal and salary information.
            </p>
          </div>

          {!loading && !editing && (
            <button
              type="button"
              onClick={startEditing}
              className="rounded-xl bg-[#0088FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] sm:text-sm"
            >
              Edit Profile
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 px-4 py-3 text-xs font-medium text-[#C9211A] sm:text-sm">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 px-4 py-3 text-xs font-medium text-[#238A3E] sm:text-sm">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-8 text-center text-sm text-[#767676] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            Loading your profile...
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">

            {/* Personal Information */}
            <section className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-7">
              <h2 className="mb-5 text-base font-bold text-[#111827]">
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
                  <span className="mt-1.5 block text-[11px] font-normal normal-case tracking-normal text-[#767676]">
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
            <section className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-7">
              <h2 className="mb-5 text-base font-bold text-[#111827]">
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
                    <div className="mt-2 flex h-12 overflow-hidden rounded-xl border border-[#EFEFEF] bg-white transition focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/15">
                      <span className="flex items-center border-r border-[#EFEFEF] bg-[#FBFBFB] px-4 text-xs font-semibold text-[#555555]">
                        NGN ₦
                      </span>

                      <input
                        className="min-w-0 flex-1 bg-white px-4 text-sm font-normal normal-case tracking-normal text-[#111827] outline-none placeholder:text-[#767676] read-only:bg-[#FBFBFB] read-only:text-[#767676]"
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
                  className="rounded-xl border border-[#EFEFEF] bg-white px-5 py-2.5 text-xs font-semibold text-[#555555] transition hover:bg-[#F7F7F7] disabled:opacity-50 sm:text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0088FF] px-6 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] disabled:opacity-50 sm:text-sm"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>
        )}

        {/* Notifications */}
        <section className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-7">
          <div className="mb-5">
            <h2 className="text-base font-bold text-[#111827]">
              Notifications
            </h2>
            <p className="mt-1 text-xs text-[#767676] sm:text-sm">
              Choose which notifications you want to receive.
            </p>
          </div>

          {notificationError && (
            <div className="mb-4 rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 px-4 py-3 text-xs font-medium text-[#C9211A] sm:text-sm">
              {notificationError}
            </div>
          )}

          {notificationNotice && (
            <div className="mb-4 rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 px-4 py-3 text-xs font-medium text-[#238A3E] sm:text-sm">
              {notificationNotice}
            </div>
          )}

          {notificationsLoading ? (
            <p className="py-4 text-sm text-[#767676]">
              Loading notification preferences...
            </p>
          ) : (
            <div className="divide-y divide-[#F5F5F5]">
              {notificationItems.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs text-[#767676]">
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
                        ? 'bg-[#0088FF]'
                        : 'bg-[#E2E8F0]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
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

          <p className="mt-4 text-xs text-[#767676]">
            Your notification preferences are saved automatically.
          </p>
        </section>

        {/* Security */}
        <section className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-7">
          <h2 className="mb-5 text-base font-bold text-[#111827]">
            Security
          </h2>

          {passwordError && (
            <div className="mb-4 rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 px-4 py-3 text-xs font-medium text-[#C9211A] sm:text-sm">
              {passwordError}
            </div>
          )}

          {passwordNotice && (
            <div className="mb-4 rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 px-4 py-3 text-xs font-medium text-[#238A3E] sm:text-sm">
              {passwordNotice}
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#111827]">
                Password
              </p>
              <p className="mt-1 text-xs text-[#767676]">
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
                className="rounded-xl border border-[#0088FF]/30 bg-white px-5 py-2.5 text-xs font-semibold text-[#0088FF] transition hover:bg-[#0088FF]/8 sm:text-sm"
              >
                Change password
              </button>
            )}
          </div>

          {showPasswordForm && (
            <form
              onSubmit={handlePasswordSubmit}
              className="mt-5 rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-4 sm:p-5"
            >
              <h3 className="mb-4 text-sm font-bold text-[#111827]">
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
                  <span className="mt-1.5 block text-[11px] font-normal normal-case tracking-normal text-[#767676]">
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
                  className="rounded-xl border border-[#EFEFEF] bg-white px-5 py-2.5 text-xs font-semibold text-[#555555] transition hover:bg-[#F7F7F7] disabled:opacity-50 sm:text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="rounded-xl bg-[#0088FF] px-6 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] disabled:opacity-50 sm:text-sm"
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