import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { resendConfirmationEmail } from '../services/api'

function VerifyEmail() {
  const location = useLocation()
  const email = location.state?.email || ''

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleResend() {
    if (!email) return

    setMessage('')
    setError('')
    setLoading(true)

    try {
      const data = await resendConfirmationEmail(email)
      setMessage(data.message || 'A new confirmation link has been sent.')
    } catch (err) {
      setError(err.message || 'Could not resend the confirmation email.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sky-100 text-2xl">
          ✉️
        </div>

        <h1 className="mt-5 text-2xl font-bold text-gray-900">
          Check your email
        </h1>

        <p className="mt-3 text-sm leading-6 text-gray-600">
          We've sent a confirmation link to:
        </p>

        {email && (
          <p className="mt-2 break-all font-semibold text-gray-900">
            {email}
          </p>
        )}

        <p className="mt-4 text-sm leading-6 text-gray-600">
          Open the email and click the confirmation link to activate your
          PaySplit account. Check your spam folder if you cannot find it.
        </p>

        {message && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {email && (
          <button
            type="button"
            onClick={handleResend}
            disabled={loading}
            className="mt-6 w-full rounded-lg border border-sky-500 px-4 py-3 text-sm font-semibold text-sky-600 hover:bg-sky-50 disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Resend confirmation link'}
          </button>
        )}

        <Link
          to="/login"
          className="mt-5 inline-block text-sm font-semibold text-sky-600 hover:underline"
        >
          Continue to login
        </Link>
      </div>
    </main>
  )
}

export default VerifyEmail