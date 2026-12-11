
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { verifyEmail, resendVerificationCode } from '../services/api'
import Landing from './Landing'

function VerifyEmail() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = location.state?.email || ''

  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  function handleCodeChange(index, value) {
    const digit = value.replace(/\D/g, '').slice(-1)

    const updated = [...code]
    updated[index] = digit
    setCode(updated)

    if (digit && index < 5) {
      document.getElementById(`code-${index + 1}`)?.focus()
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !code[index] && index > 0) {
      document.getElementById(`code-${index - 1}`)?.focus()
    }
  }

  async function handleVerify(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const token = code.join('')

    if (token.length !== 6) {
      setError('Please enter the complete six-digit code.')
      return
    }

    setLoading(true)

    try {
      await verifyEmail(email, token)
      navigate('/login', {
        replace: true,
        state: { message: 'Email verified successfully. You can now sign in.' },
      })
    } catch (err) {
      setError(err.message || 'Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    setError('')
    setMessage('')

    try {
      const data = await resendVerificationCode(email)
      setMessage(data.message || 'A new code has been sent.')
      setCode(['', '', '', '', '', ''])
    } catch (err) {
      setError(err.message || 'Could not resend the code.')
    }
  }

  if (!email) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="rounded-xl bg-white p-8 text-center shadow">
          <p className="text-sm text-gray-700">
            Please register or enter your email address first.
          </p>
          <Link to="/register" className="mt-4 inline-block text-sm font-semibold text-sky-600">
            Create an account
          </Link>
        </div>
      </div>
    )
  }

  return (
    <main className="relative min-h-screen">
      <Landing />

      <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-sm">
        <div className="relative my-auto w-full max-w-[390px] rounded-xl bg-white px-6 py-8 shadow-2xl sm:px-8">

          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Close verification"
            className="absolute right-5 top-5 rounded-full p-1 text-gray-400 hover:bg-gray-100"
          >
            <X size={19} />
          </button>

          <div className="flex justify-center">
            <div className="relative h-7 w-7 rounded-md bg-black">
              <div className="absolute left-3 top-0 h-7 w-1.5 rotate-45 rounded-sm bg-white" />
            </div>
          </div>

          <h1 className="mt-3 text-center text-xl font-bold text-gray-900">
            Please check your email
          </h1>

          <p className="mt-2 text-center text-xs text-gray-500">
            We've sent a code to {email}
          </p>

          <form onSubmit={handleVerify} className="mt-7">
            <div className="flex justify-center gap-2">
              {code.map((digit, index) => (
                <input
                  key={index}
                  id={`code-${index}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={digit}
                  onChange={(event) => handleCodeChange(index, event.target.value)}
                  onKeyDown={(event) => handleKeyDown(index, event)}
                  className="h-12 w-10 rounded-lg border border-gray-200 text-center text-lg font-semibold text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              ))}
            </div>

            <p className="mt-4 text-center text-xs text-gray-500">
              Didn't get a code?{' '}
              <button
                type="button"
                onClick={handleResend}
                className="font-semibold text-sky-600 hover:underline"
              >
                Click to resend
              </button>
            </p>

            {message && (
              <p className="mt-3 rounded-lg bg-green-50 p-3 text-xs text-green-700">
                {message}
              </p>
            )}

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-5 w-full rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-600 disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify email'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}

export default VerifyEmail
