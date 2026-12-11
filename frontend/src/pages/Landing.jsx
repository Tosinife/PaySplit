
import { Link } from 'react-router-dom'
import { Apple, Play } from 'lucide-react'

function Landing() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050708] text-white">

      {/* Blue background glow from the Figma design */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_80%,#003d62_0%,#001c2c_30%,transparent_65%)]" />

      {/* Navigation */}
      <header className="relative z-10 flex h-16 items-center justify-between px-6 md:px-10">
        <Link to="/" className="flex items-center gap-2">
            <svg
                width="23"
                height="19"
                viewBox="0 0 23 19"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <path
                    d="M4 3.5C5 2 6.5 1 9 1H19L13 8H3C1 8 0 6 1.5 4.5L4 3.5Z"
                    fill="#24B8F2"
                />
                <path
                    d="M10 10H20L16 15C15 16.5 13.5 17.5 11 17.5H3L8 11.5C8.5 10.5 9 10 10 10Z"
                    fill="#168BD5"
                />
            </svg>

            <span className="text-sm font-semibold text-white">PaySplit</span>
        </Link>

        <nav className="hidden items-center gap-9 text-xs text-gray-300 md:flex">
          <a href="#about" className="transition hover:text-sky-400">
            About PaySplit
          </a>
          <a href="#blog" className="transition hover:text-sky-400">
            Blog
          </a>
          <a href="#contact" className="transition hover:text-sky-400">
            Contact
          </a>
        </nav>

        <div className="flex items-center gap-5">
          <Link
            to="/login"
            className="text-xs font-medium text-white hover:text-sky-400"
          >
            Login →
          </Link>

          <Link
            to="/login"
            className="rounded-lg bg-[#20b8f4] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 hover:bg-sky-500"
          >
            Get Started →
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section
        id="about"
        className="relative z-10 grid min-h-[calc(100vh-64px)] items-center gap-8 px-6 pb-16 pt-12 md:grid-cols-[0.9fr_1.4fr] md:px-10 md:pt-0"
      >
        <div className="relative z-20 max-w-[470px]">
          <h1 className="text-[38px] font-medium leading-[0.98] tracking-[-1.5px] sm:text-5xl lg:text-[54px]">
            We automate
            <br />
            salary partitions
            <br />
            that ignite
            <br />
            financial clarity.
          </h1>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#"
              className="flex items-center gap-2 rounded-full bg-black/80 px-4 py-2 text-white"
            >
              <Apple size={23} />
              <span className="text-left text-[9px] leading-tight">
                Download on the
                <strong className="block text-sm">App Store</strong>
              </span>
            </a>

            <a
              href="#"
              className="flex items-center gap-2 rounded-full bg-black/80 px-4 py-2 text-white"
            >
              <Play size={21} fill="white" />
              <span className="text-left text-[9px] leading-tight">
                Download on the
                <strong className="block text-sm">Google play</strong>
              </span>
            </a>
          </div>
        </div>

        {/* Original Figma laptop artwork will be inserted here */}
        <div className="relative min-h-[300px] md:min-h-[470px]">
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-xs text-slate-500">
              Original PaySplit laptop artwork goes here
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Landing
