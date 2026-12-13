import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, Wifi } from 'lucide-react'
import { PaysplitLogo } from '../components/PaysplitLogo'

function Landing() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#F7F7F7] text-[#111827]">
      <header className="relative z-10 mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-4 sm:px-6 md:px-12">
        <Link to="/" className="flex items-center gap-2 text-[#000000]">
          <PaysplitLogo className="h-6 w-6 text-[#0088FF]" />
          <span className="text-lg font-bold tracking-tight">Paysplit</span>
        </Link>

        <nav className="hidden items-center gap-8 text-xs font-medium text-[#767676] md:flex">
          <a href="#home" className="font-semibold text-[#000000]">
            Home
          </a>
          <a href="#company" className="transition hover:text-[#0088FF]">
            Company
          </a>
          <a href="#blog" className="transition hover:text-[#0088FF]">
            Blog
          </a>
          <a href="#pricing" className="transition hover:text-[#0088FF]">
            Pricing
          </a>
          <a
            href="#pages"
            className="inline-flex items-center gap-1 transition hover:text-[#0088FF]"
          >
            <span>Pages</span>
            <ChevronDown size={13} />
          </a>
        </nav>

        <Link
          to="/register"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#000000] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#111827]"
        >
          <span>Get Started</span>
          <ArrowRight size={14} />
        </Link>
      </header>

      <section
        id="home"
        className="relative flex flex-col items-center px-4 pt-14 text-center sm:px-6 md:pt-20"
      >
        <div className="pointer-events-none absolute inset-x-0 top-12 -z-0 mx-auto h-[500px] max-w-5xl bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.98)_0%,rgba(0,136,255,0.14)_52%,transparent_75%)]" />

        <div className="relative z-10 max-w-4xl">
          <h1 className="text-4xl font-light leading-[1.05] tracking-[-1.8px] text-[#111827] sm:text-5xl md:text-[64px] md:tracking-[-2.6px]">
            Manage Your Finances
            <br />
            Easier Than Ever
          </h1>

          <p className="mx-auto mt-4 max-w-[540px] text-xs leading-6 text-[#767676] sm:text-sm">
            Take control of your salary with smarter, simpler and more
            convenient automated financial management.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-6 sm:gap-7">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#000000] px-6 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#111827]"
            >
              <span>Get Started</span>
              <ArrowRight size={14} />
            </Link>

            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] transition hover:text-[#0088FF]"
            >
              <span>Login</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Overlapping PaySplit Cards Visual */}
        <div className="relative z-10 mt-12 flex w-full max-w-[980px] items-end justify-center px-2 sm:mt-14">
          {/* Left Blue Card */}
          <div className="relative -mr-10 hidden h-[210px] w-[300px] flex-col justify-between rounded-2xl border border-white/30 bg-gradient-to-br from-[#67B8FF] via-[#2B99FF] to-[#0077E6] p-5 text-left text-white shadow-[0_20px_45px_rgba(0,136,255,0.22)] sm:flex md:h-[235px] md:w-[340px]">
            <div className="flex items-center gap-2">
              <PaysplitLogo className="h-5 w-5 text-white" />
              <span className="text-sm font-semibold tracking-tight">
                Paysplit
              </span>
            </div>
            <div className="text-[11px] text-white/80">Card Number</div>
          </div>

          {/* Center White Card */}
          <div className="relative z-20 flex h-[225px] w-full max-w-[360px] flex-col justify-between rounded-2xl border border-[#EFEFEF] bg-white p-6 text-left text-[#111827] shadow-[0_24px_60px_rgba(15,23,42,0.12)] sm:h-[255px] sm:max-w-[380px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PaysplitLogo className="h-7 w-7 text-[#0088FF]" slashColor="#FFFFFF" />
                <span className="text-sm font-bold tracking-tight text-[#000000]">
                  Paysplit
                </span>
              </div>
              <Wifi size={18} className="rotate-90 text-[#111827]" />
            </div>

            <div>
              <p className="text-[11px] text-[#767676]">Card Number</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#414141]">
                <span>•••• •••• •••• 2345</span>
                <PaysplitLogo className="h-3.5 w-3.5 text-[#414141]" />
              </p>
            </div>
          </div>

          {/* Right Dark Card */}
          <div className="relative -ml-10 hidden h-[210px] w-[300px] flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br from-[#2A2D32] to-[#111317] p-5 text-left text-white shadow-[0_20px_45px_rgba(0,0,0,0.25)] sm:flex md:h-[235px] md:w-[340px]">
            <div className="flex justify-end">
              <Wifi size={17} className="rotate-90 text-white/80" />
            </div>
            <div>
              <p className="text-[11px] text-white/55">Card Number</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium tracking-wider text-white/85">
                <span>•••• •••• •••• 2345</span>
                <PaysplitLogo className="h-3.5 w-3.5 text-white/85" />
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Landing