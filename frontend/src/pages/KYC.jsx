import { useCallback, useEffect, useState } from 'react'
import { getKYCStatus, startKYC } from '../services/api'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ShieldCheck,
  UserRound,
  Loader2,
  AlertCircle,
  LockKeyhole,
} from 'lucide-react'

const steps = [
  { title: 'Profile Basics', icon: UserRound },
  { title: 'Identity Verification', icon: ShieldCheck },
]

function KYC() {
  const [step, setStep] = useState(0)
  const [verification, setVerification] = useState(null)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')

  const [country, setCountry] = useState('Nigeria')
  const [phone, setPhone] = useState('')
  const [region, setRegion] = useState('nigeria')

  const [idType, setIdType] = useState('BVN')
  const [idNumber, setIdNumber] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')

  const loadStatus = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getKYCStatus()
      const currentVerification = data.verification || null

      setVerification(currentVerification)

      if (currentVerification?.status === 'verified') {
        setStep(2)
      } else {
        setStep(0)
      }
    } catch (err) {
      setError(err.message || 'Unable to load verification status.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  function continueFromProfile() {
    if (!phone.trim()) {
      setError('Please enter your mobile phone number.')
      return
    }

    setError('')
    setStep(1)
  }

  function changeRegion(value) {
    setRegion(value)
    setIdType(value === 'nigeria' ? 'BVN' : 'International Passport')
    setIdNumber('')
    setError('')
  }

  async function submitIdentity() {
    if (!firstName.trim() || !lastName.trim() || !idNumber.trim()) {
      setError('Please complete all required identity fields.')
      return
    }

    if (idType === 'International Passport' && !dateOfBirth) {
      setError('Date of birth is required for passport verification.')
      return
    }

    const idTypeMap = {
      BVN: 'bvn',
      NIN: 'nin',
      'International Passport': 'passport',
      "Nigerian Driver's Licence": 'ndl',
    }

    const verificationData = {
      idType: idTypeMap[idType],
      idNumber: idNumber.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(dateOfBirth ? { dateOfBirth } : {}),
    }

    setStarting(true)
    setError('')

    try {
      const data = await startKYC(verificationData)

      setVerification(data.verification || null)

      if (data.verification?.status === 'verified') {
        setStep(2)
      } else if (data.result?.recommendation === 'review') {
        setError(
          'Your identity verification requires further review. Please contact support.'
        )
      } else {
        setError(
          'Your identity could not be verified. Please check your details and try again.'
        )
      }
    } catch (err) {
      setError(err.message || 'Identity verification failed.')
    } finally {
      setStarting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 bg-[#F7F7F7]">
        <Loader2 className="h-6 w-6 animate-spin text-[#0088FF]" />
        <span className="text-sm font-medium text-[#767676]">
          Loading onboarding...
        </span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] px-4 py-6 sm:px-6 md:px-8 lg:py-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0088FF]">
            Account setup
          </p>

          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
            Complete your onboarding
          </h1>

          <p className="mt-1.5 text-sm text-[#767676]">
            Complete the steps below to set up your PaySplit account.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#FF3830]/25 bg-[#FF3830]/10 p-4 text-sm text-[#C9211A]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF3830]" />
            <span>{error}</span>
          </div>
        )}

        {step === 2 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-[#EFEFEF] bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:px-12">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#34C759]/12">
              <CheckCircle2 className="h-11 w-11 text-[#34C759]" />
            </div>

            <h2 className="mt-6 text-2xl font-bold tracking-tight text-[#000000]">
              Identity Approved
            </h2>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#767676]">
              Your identity verification has been completed successfully.
            </p>

            <p className="mt-4 text-xs font-medium text-[#767676]">
              Verification provider: Ninja Sandbox
            </p>

            <button
              type="button"
              onClick={() => window.location.assign('/dashboard')}
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0088FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8] sm:w-auto"
            >
              <span>Continue to Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:grid-cols-[290px_1fr]">

            <aside className="border-b border-[#EFEFEF] bg-[#FBFBFB] p-6 md:border-b-0 md:border-r md:p-8">
              <h2 className="text-base font-bold text-[#000000]">
                Onboarding
              </h2>

              <p className="mt-1.5 text-xs leading-5 text-[#767676]">
                Follow the steps to complete your identity setup.
              </p>

              <div className="mt-8 space-y-7 md:mt-10 md:space-y-8">
                {steps.map((item, index) => {
                  const Icon = item.icon
                  const completed = index < step
                  const active = index === step

                  return (
                    <div key={item.title} className="flex gap-3.5">
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
                            completed
                              ? 'bg-[#34C759]/15 text-[#238A3E]'
                              : active
                                ? 'bg-[#0088FF] text-white shadow-[0_4px_12px_rgba(0,136,255,0.28)]'
                                : 'bg-[#F2F4F7] text-[#767676]'
                          }`}
                        >
                          {completed ? (
                            <Check className="h-5 w-5" />
                          ) : (
                            <Icon className="h-5 w-5" />
                          )}
                        </div>

                        {index !== steps.length - 1 && (
                          <div className="mt-2 h-8 w-px bg-[#E5E7EB]" />
                        )}
                      </div>

                      <div className="pt-1.5">
                        <p
                          className={`text-sm font-semibold ${
                            active ? 'text-[#0088FF]' : 'text-[#111827]'
                          }`}
                        >
                          {item.title}
                        </p>

                        <p className="mt-0.5 text-xs text-[#767676]">
                          {completed
                            ? 'Completed'
                            : active
                              ? 'In progress'
                              : 'Upcoming'}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </aside>

            <main className="p-6 sm:p-8 md:p-10">

              {step === 0 && (
                <div className="mx-auto max-w-lg">

                  <div className="mb-7">
                    <h2 className="text-xl font-bold tracking-tight text-[#000000]">
                      Profile Basics
                    </h2>

                    <p className="mt-1.5 text-sm text-[#767676]">
                      Tell us where you are located and provide your mobile
                      number.
                    </p>
                  </div>

                  <div className="space-y-5">

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Country
                      </label>

                      <select
                        value={country}
                        onChange={(e) => {
                          const value = e.target.value
                          setCountry(value)
                          changeRegion(
                            value === 'Nigeria' ? 'nigeria' : 'international'
                          )
                        }}
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      >
                        <option>Nigeria</option>
                        <option>Ghana</option>
                        <option>United Kingdom</option>
                        <option>United States</option>
                        <option>Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Mobile phone number
                      </label>

                      <div className="flex gap-2">
                        <div className="flex items-center rounded-xl border border-[#EFEFEF] bg-[#F7F7F7] px-3.5 text-sm font-semibold text-[#414141]">
                          {country === 'Nigeria'
                            ? '+234'
                            : country === 'Ghana'
                              ? '+233'
                              : country === 'United Kingdom'
                                ? '+44'
                                : country === 'United States'
                                  ? '+1'
                                  : '+'}
                        </div>

                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Enter phone number"
                          className="min-w-0 flex-1 rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={continueFromProfile}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0088FF] px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8]"
                    >
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="mx-auto max-w-lg">

                  <div className="mb-7">
                    <h2 className="text-xl font-bold tracking-tight text-[#000000]">
                      Identity Verification
                    </h2>

                    <p className="mt-1.5 text-sm text-[#767676]">
                      Enter your identity details for verification.
                    </p>
                  </div>

                  <div className="space-y-5">

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        First name
                      </label>

                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Enter your first name"
                        autoComplete="given-name"
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Last name
                      </label>

                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Enter your last name"
                        autoComplete="family-name"
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Verification region
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2">

                        <button
                          type="button"
                          onClick={() => changeRegion('nigeria')}
                          className={`rounded-xl border p-4 text-left transition ${
                            region === 'nigeria'
                              ? 'border-[#0088FF] bg-[#0088FF]/8'
                              : 'border-[#EFEFEF] bg-[#FBFBFB] hover:border-[#D4D4D8]'
                          }`}
                        >
                          <p className="text-sm font-semibold text-[#111827]">
                            Nigeria Identity
                          </p>

                          <p className="mt-1 text-xs text-[#767676]">
                            BVN or National ID
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => changeRegion('international')}
                          className={`rounded-xl border p-4 text-left transition ${
                            region === 'international'
                              ? 'border-[#0088FF] bg-[#0088FF]/8'
                              : 'border-[#EFEFEF] bg-[#FBFBFB] hover:border-[#D4D4D8]'
                          }`}
                        >
                          <p className="text-sm font-semibold text-[#111827]">
                            International ID
                          </p>

                          <p className="mt-1 text-xs text-[#767676]">
                            International identity document
                          </p>
                        </button>

                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Identification type
                      </label>

                      <select
                        value={idType}
                        onChange={(e) => {
                          setIdType(e.target.value)
                          setIdNumber('')
                        }}
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      >
                        {region === 'nigeria' ? (
                          <>
                            <option value="BVN">BVN</option>
                            <option value="NIN">NIN</option>
                            <option value="Nigerian Driver's Licence">
                              Nigerian Driver's Licence
                            </option>
                          </>
                        ) : (
                          <option value="International Passport">
                            International Passport
                          </option>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Identification number
                      </label>

                      <input
                        type="text"
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        placeholder="Enter identification number"
                        autoComplete="off"
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      />
                    </div>

                    {idType === 'International Passport' && (
                      <div>
                        <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                          Date of birth
                        </label>

                        <input
                          type="date"
                          value={dateOfBirth}
                          onChange={(e) => setDateOfBirth(e.target.value)}
                          className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                        />
                      </div>
                    )}

                    <div className="rounded-xl border border-[#0088FF]/20 bg-[#0088FF]/8 p-4">
                      <div className="flex gap-2.5">
                        <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#0088FF]" />

                        <p className="text-xs leading-5 text-[#0F324A]">
                          Your identity details will be submitted securely
                          through PaySplit's backend to Ninja Sandbox for
                          verification. Use the provider's test details only.
                          Do not enter your real BVN, NIN or passport number.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">

                      <button
                        type="button"
                        onClick={() => {
                          setError('')
                          setStep(0)
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl border border-[#EFEFEF] bg-white px-5 py-3 text-sm font-semibold text-[#414141] transition hover:bg-[#F7F7F7]"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                      </button>

                      <button
                        type="button"
                        onClick={submitIdentity}
                        disabled={starting}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0088FF] px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8] disabled:opacity-60"
                      >
                        {starting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <span>Verify {idType}</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>

                    </div>

                  </div>
                </div>
              )}

            </main>
          </div>
        )}

        {step !== 2 && (
          <div className="mt-5 flex items-center justify-between">
            <p className="text-xs text-[#767676]">
              Verification status:{' '}
              <span className="font-semibold capitalize text-[#111827]">
                {verification?.status || 'Not started'}
              </span>
            </p>

            <button
              type="button"
              onClick={loadStatus}
              className="text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
            >
              Refresh status
            </button>
          </div>
        )}

      </div>
    </div>
  )
}

export default KYC