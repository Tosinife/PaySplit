import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { resetPassword } from '../services/api'
import { PaysplitLogo } from '../components/PaysplitLogo'

export default function ResetPassword() {
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Supabase PKCE sends the recovery code in the URL query string.
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!code) {
      setError(
        'This password reset link is invalid or expired. Please request a new one.'
      )
      return
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await resetPassword(code, password)
      setSuccess(response.message)

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      )

      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      setError(
        err.message || 'Password reset failed. Please request a new link.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7F7] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.04)] sm:p-8">
        <div className="mb-7 text-center">
          <div className="inline-flex items-center justify-center gap-2">
            <PaysplitLogo className="h-7 w-7 text-[#0088FF]" slashColor="#FFFFFF" />
            <h1 className="text-2xl font-bold tracking-tight text-[#000000]">
              PaySplit
            </h1>
          </div>

          <h2 className="mt-6 text-xl font-bold tracking-tight text-[#111827]">
            Reset Password
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-[#767676] sm:text-sm">
            Create a new password for your PaySplit account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="newPassword"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]"
            >
              New Password
            </label>
            <div className="relative">
              <input
                id="newPassword"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-3 pr-11 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#767676] transition hover:bg-[#F2F2F2] hover:text-[#111827]"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirmNewPassword"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="confirmNewPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-3 pr-11 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((visible) => !visible)}
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#767676] transition hover:bg-[#F2F2F2] hover:text-[#111827]"
              >
                {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 p-3 text-xs font-medium text-[#C9211A]">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 p-3 text-xs font-medium text-[#238A3E]">
              {success} Redirecting to login...
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !!success}
            className="mt-2 w-full rounded-xl bg-[#0088FF] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#767676]">
          <Link
            to="/login"
            className="font-semibold text-[#0088FF] hover:underline"
          >
            Back to Login
          </Link>
        </p>
      </div>
    </main>
  )
}