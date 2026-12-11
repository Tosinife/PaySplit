
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, X } from 'lucide-react'
import { registerUser } from '../services/api'
import Landing from './Landing'

function Register() {
  const navigate = useNavigate()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      const data = await registerUser({
        full_name: `${firstName.trim()} ${lastName.trim()}`,
        email: email.trim(),
        phone: phone.trim(),
        password,
        country_code: 'NG',
        preferred_currency: 'NGN',
      })

      navigate('/verify-email', {
        state: { email: email.trim() },
    })
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative min-h-screen">
      <Landing />

      <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-sm">
        <div className="relative my-auto w-full max-w-[390px] rounded-xl bg-white px-6 py-8 shadow-2xl sm:px-8">

          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Close registration"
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
            Create an account
          </h1>

          <p className="mt-1 text-center text-xs text-gray-500">
            Enter your details to create an account.
          </p>

          {success ? (
            <div className="mt-7">
              <p className="rounded-lg bg-green-50 p-4 text-sm leading-6 text-green-700">
                {success}
              </p>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="mt-5 w-full rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-600"
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="firstName" className="mb-2 block text-xs font-medium text-gray-700">
                    First Name
                  </label>
                  <input
                    id="firstName"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    placeholder="First name"
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label htmlFor="lastName" className="mb-2 block text-xs font-medium text-gray-700">
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    placeholder="Last name"
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="registerEmail" className="mb-2 block text-xs font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  id="registerEmail"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                  className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label htmlFor="phone" className="mb-2 block text-xs font-medium text-gray-700">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                  required
                  className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label htmlFor="registerPassword" className="mb-2 block text-xs font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="registerPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-3 pr-11 text-sm outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-xs text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Creating account...' : 'Continue'}
              </button>
            </form>
          )}

          <p className="mt-4 text-center text-xs text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-sky-600 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}

export default Register
