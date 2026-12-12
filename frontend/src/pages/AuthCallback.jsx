
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { verifyEmailConfirmation } from '../services/api'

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
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        {status === 'checking' && (
          <p className="text-sm text-gray-600">{message}</p>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
              ✓
            </div>

            <h1 className="mt-5 text-2xl font-bold text-gray-900">
              Email confirmed
            </h1>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              {message}
            </p>

            <Link
              to="/login"
              className="mt-6 inline-block w-full rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-600"
            >
              Continue to login
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <h1 className="text-2xl font-bold text-red-600">
              Confirmation unsuccessful
            </h1>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              {message}
            </p>

            <Link
              to="/register"
              className="mt-6 inline-block text-sm font-semibold text-sky-600 hover:underline"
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
