import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, X } from 'lucide-react'
import { registerUser } from '../services/api'
import { PaysplitLogo } from '../components/PaysplitLogo'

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
      await registerUser({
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
    <main className="relative h-screen w-full overflow-hidden bg-[#050709] text-white">
      {/* Figma Dark Hero Backdrop (locked side-by-side layout, zero stacking) */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-full w-full select-none bg-[radial-gradient(circle_at_75%_60%,rgba(14,72,108,0.38)_0%,rgba(5,7,9,0.98)_65%,#050709_100%)]"
      >
        {/* Top Navigation */}
        <header className="relative z-20 mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-8 md:px-12">
          <div className="flex items-center gap-2">
            <PaysplitLogo className="h-5 w-5 text-[#0088FF]" slashColor="#FFFFFF" />
            <span className="text-sm font-semibold tracking-tight text-white">
              Paysplit
            </span>
          </div>

          <div className="hidden items-center gap-8 text-xs text-white/75 sm:flex">
            <span>About PaySplit</span>
            <span>Blog</span>
            <span>Contact</span>
          </div>

          <div className="flex items-center gap-5 text-xs">
            <span className="text-white/85">Login →</span>
            <span className="rounded-md bg-[#0088FF] px-3.5 py-2 font-semibold text-white">
              Get Started →
            </span>
          </div>
        </header>

        {/* Hero Split: Left Text + Right Laptop */}
        <div className="relative mx-auto flex h-[calc(100vh-76px)] max-w-[1440px] items-center px-8 md:px-12">
          {/* Left Copy */}
          <div className="relative z-10 w-full max-w-[440px] md:w-[44%]">
            <h1 className="text-3xl font-semibold leading-[1.08] tracking-[-1.2px] text-white sm:text-4xl lg:text-[46px]">
              We automate salary partitions that ignite financial clarity.
            </h1>

            <div className="mt-7 flex items-center gap-3">
              <div className="flex items-center gap-2.5 rounded-lg border border-white/15 bg-black/85 px-3.5 py-2">
                <span className="text-base leading-none text-white"></span>
                <span className="text-left leading-tight">
                  <span className="block text-[9px] text-white/65">
                    Download on the
                  </span>
                  <span className="block text-xs font-semibold text-white">
                    App Store
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-2.5 rounded-lg border border-white/15 bg-black/85 px-3.5 py-2">
                <span className="text-xs leading-none text-[#34C759]">▶</span>
                <span className="text-left leading-tight">
                  <span className="block text-[9px] text-white/65">
                    Download on the
                  </span>
                  <span className="block text-xs font-semibold text-white">
                    Google play
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Right Laptop Image (anchored right & bottom, blended seamlessly) */}
          <div className="pointer-events-none absolute bottom-0 right-0 flex w-[68%] max-w-[920px] items-end justify-end md:w-[62%]">
            <img
              src="/images/paysplit-laptop-hero.png"
              alt=""
              className="block h-auto w-full object-contain object-right-bottom mix-blend-lighten"
            />
          </div>
        </div>
      </div>

      {/* Centered Sign Up Modal */}
      <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/45 px-4 py-8">
        <div className="relative my-auto w-full max-w-[400px] rounded-2xl border border-[#EFEFEF] bg-white px-6 py-8 text-[#111827] shadow-[0_24px_60px_rgba(0,0,0,0.5)] sm:px-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Close registration"
            className="absolute right-5 top-5 rounded-full p-1 text-[#767676] transition hover:bg-[#F7F7F7] hover:text-[#111827]"
          >
            <X size={19} />
          </button>

          <div className="flex justify-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0088FF] text-sm font-extrabold text-white">
              P
            </span>
          </div>

          <h1 className="mt-3.5 text-center text-xl font-bold tracking-tight text-[#000000]">
            Create an account
          </h1>

          <p className="mt-1 text-center text-xs text-[#767676]">
            Enter your details to create an account.
          </p>

          {success ? (
            <div className="mt-6">
              <p className="rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 p-4 text-sm leading-6 text-[#238A3E]">
                {success}
              </p>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="mt-5 w-full rounded-xl bg-[#0088FF] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#007CE8]"
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-1.5 block text-xs font-semibold text-[#414141]"
                  >
                    First Name
                  </label>
                  <input
                    id="firstName"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    placeholder="First name"
                    required
                    className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-1.5 block text-xs font-semibold text-[#414141]"
                  >
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    placeholder="Last name"
                    required
                    className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="registerEmail"
                  className="mb-1.5 block text-xs font-semibold text-[#414141]"
                >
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
                  className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="mb-1.5 block text-xs font-semibold text-[#414141]"
                >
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
                  className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="registerPassword"
                  className="mb-1.5 block text-xs font-semibold text-[#414141]"
                >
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

              {error && (
                <p className="rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 p-3 text-xs font-medium text-[#C9211A]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0088FF] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Creating account...' : 'Continue'}
              </button>
            </form>
          )}

          <p className="mt-4 text-center text-xs text-[#767676]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#0088FF] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}

export default Register