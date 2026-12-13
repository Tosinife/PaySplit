import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, AlertCircle, LoaderCircle } from 'lucide-react'
import { verifyEmailConfirmation } from '../services/api'
import { PaysplitLogo } from '../components/PaysplitLogo'

function AuthCallback() {
  const [status, setStatus] = useState('checking')
  const [message, setMessage] = useState('Checking your confirmation link...')

  useEffect(() => {
    let active = true

    async function checkConfirmation() {
      const query = new URLSearchParams(window.location.search)
      const hash = new URLSearchParams(
        window.location.hash.replace(/^#/, '')
      )

      const error =
        query.get('error_description') ||
        query.get('error') ||
        hash.get('error_description') ||
        hash.get('error')

      if (error) {
        if (active) {
          setStatus('error')
          setMessage(error)
        }
        return
      }

      const accessToken = hash.get('access_token')
      const confirmationType = hash.get('type')

      if (!accessToken || confirmationType !== 'signup') {
        if (active) {
          setStatus('error')
          setMessage(
            'This confirmation link is invalid, incomplete, or expired. Please request a new confirmation email.'
          )
        }
        return
      }

      try {
        await verifyEmailConfirmation(accessToken)

        if (active) {
          setStatus('success')
          setMessage(
            'Your email address has been confirmed. You can now sign in to PaySplit.'
          )
        }
      } catch (error) {
        if (active) {
          setStatus('error')
          setMessage(error.message)
        }
      }
    }

    checkConfirmation()

    return () => {
      active = false
    }
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7F7] px-4 py-10 sm:px-5">
      <div className="w-full max-w-md rounded-2xl border border-[#EFEFEF] bg-white p-6 text-center shadow-[0_4px_24px_rgba(0,0,0,0.04)] sm:p-8">
        <div className="mb-6 flex items-center justify-center gap-2">
          <PaysplitLogo className="h-5 w-5 text-[#0088FF]" slashColor="#FFFFFF" />
          <span className="text-lg font-bold tracking-tight text-[#000000]">
            PaySplit
          </span>
        </div>

        {status === 'checking' && (
          <div className="flex flex-col items-center justify-center gap-3 py-6">
            <LoaderCircle size={28} className="animate-spin text-[#0088FF]" />
            <p className="text-sm font-medium text-[#767676]">{message}</p>
          </div>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#34C759]/15 text-[#238A3E]">
              <Check size={28} strokeWidth={2.5} />
            </div>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#000000]">
              Email confirmed
            </h1>

            <p className="mt-2.5 text-sm leading-6 text-[#767676]">
              {message}
            </p>

            <Link
              to="/login"
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#0088FF] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8]"
            >
              Continue to login
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FF3830]/12 text-[#FF3830]">
              <AlertCircle size={28} />
            </div>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#C9211A]">
              Confirmation unsuccessful
            </h1>

            <p className="mt-2.5 text-sm leading-6 text-[#767676]">
              {message}
            </p>

            <Link
              to="/register"
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#0088FF] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8]"
            >
              Return to registration
            </Link>
          </>
        )}
      </div>
    </main>
  )
}

export default AuthCallback