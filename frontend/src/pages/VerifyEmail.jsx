import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { resendConfirmationEmail } from '../services/api'
import { PaysplitLogo } from '../components/PaysplitLogo'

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
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7F7] px-4 py-10 sm:px-5">
      <div className="w-full max-w-md rounded-2xl border border-[#EFEFEF] bg-white p-6 text-center shadow-[0_4px_24px_rgba(0,0,0,0.04)] sm:p-8">
        <div className="mb-6 flex items-center justify-center gap-2">
          <PaysplitLogo className="h-7 w-7 text-[#0088FF]" slashColor="#FFFFFF" />
          <span className="text-lg font-bold tracking-tight text-[#000000]">
            PaySplit
          </span>
        </div>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0088FF]/12 text-[#0088FF]">
          <Mail size={24} />
        </div>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#000000]">
          Check your email
        </h1>

        <p className="mt-2.5 text-sm leading-6 text-[#767676]">
          We&apos;ve sent a confirmation link to:
        </p>

        {email && (
          <p className="mt-1.5 break-all rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2 text-sm font-semibold text-[#111827]">
            {email}
          </p>
        )}

        <p className="mt-4 text-sm leading-6 text-[#767676]">
          Open the email and click the confirmation link to activate your
          PaySplit account. Check your spam folder if you cannot find it.
        </p>

        {message && (
          <p className="mt-4 rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 p-3 text-xs font-medium text-[#238A3E]">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 p-3 text-xs font-medium text-[#C9211A]">
            {error}
          </p>
        )}

        {email && (
          <button
            type="button"
            onClick={handleResend}
            disabled={loading}
            className="mt-6 w-full rounded-xl border border-[#0088FF]/30 bg-[#0088FF]/8 px-4 py-3 text-sm font-semibold text-[#0088FF] transition hover:bg-[#0088FF]/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Resend confirmation link'}
          </button>
        )}

        <Link
          to="/login"
          className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#0088FF] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8]"
        >
          Continue to login
        </Link>
      </div>
    </main>
  )
}

export default VerifyEmail