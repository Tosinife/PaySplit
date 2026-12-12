
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, X } from 'lucide-react'
import { loginUser } from '../services/api'
import Landing from './Landing'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = await loginUser(email.trim(), password)

      if (data.user.role === 'admin') {
        navigate('/admin', { replace: true })
      } else if (data.user.role === 'user') {
        navigate('/dashboard', { replace: true })
      } else {
        throw new Error('Your account does not have an authorised role.')
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative min-h-screen">
      {/* Landing page behind the login modal */}
      <Landing />

      {/* Darkened and blurred background */}
      <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-sm">
        {/* Login modal */}
        <div className="relative my-auto w-full max-w-[390px] rounded-xl bg-white px-6 py-8 shadow-2xl sm:px-8">

          {/* Close button */}
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Close login"
            className="absolute right-5 top-5 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={19} />
          </button>

          {/* Logo */}
          <div className="flex justify-center">
            <div className="relative h-7 w-7 rounded-md bg-black">
              <div className="absolute left-3 top-0 h-7 w-1.5 rotate-45 rounded-sm bg-white" />
            </div>
          </div>

          {/* Heading */}
          <h1 className="mt-3 text-center text-xl font-bold text-gray-900">
            Welcome back!
          </h1>

          <p className="mt-1 text-center text-xs text-gray-500">
            Please enter your details, to log in to your account.
          </p>

          {/* Login form */}
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-xs font-medium text-gray-700"
              >
                Email
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                required
                autoComplete="email"
                className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-xs font-medium text-gray-700"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-gray-200 px-3 py-3 pr-11 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />

                <div className="flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-sm font-medium text-blue-600 hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-xs text-red-600">
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Confirm'}
            </button>
          </form>

          {/* Registration prompt */}
          <p className="mt-4 text-center text-xs text-gray-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-sky-600 hover:underline">
              Create One
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}

export default Login
