import { Link } from 'react-router-dom'

function Landing() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f4f6f9] text-[#17191d]">
      <header className="relative z-10 mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-6 md:px-12">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#27a9e8] text-white">
            <span className="text-lg font-bold">P</span>
          </span>
          <span className="text-sm font-semibold">Paysplit</span>
        </Link>

        <nav className="hidden items-center gap-8 text-xs text-[#60636b] md:flex">
          <a href="#home" className="text-[#17191d]">Home</a>
          <a href="#company" className="transition hover:text-sky-600">Company</a>
          <a href="#blog" className="transition hover:text-sky-600">Blog</a>
          <a href="#pricing" className="transition hover:text-sky-600">Pricing</a>
          <a href="#pages" className="transition hover:text-sky-600">Pages⌄</a>
        </nav>

        <Link
          to="/register"
          className="rounded-lg bg-black px-5 py-3 text-[11px] font-semibold text-white transition hover:bg-[#222]"
        >
          Get Started →
        </Link>
      </header>

      <section
        id="home"
        className="relative flex flex-col items-center px-5 pt-16 text-center md:pt-20"
      >
        <div className="pointer-events-none absolute inset-x-0 top-20 -z-0 mx-auto h-[420px] max-w-5xl bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.95)_0%,rgba(226,239,250,0.65)_48%,transparent_75%)]" />

        <div className="relative z-10 max-w-4xl">
          <h1 className="text-[42px] font-light leading-[0.98] tracking-[-2px] text-[#25272c] sm:text-5xl md:text-[64px] md:tracking-[-2.8px]">
            Manage Your Finances
            <br />
            Easier Than Ever
          </h1>

          <p className="mx-auto mt-4 max-w-[540px] text-[11px] leading-[1.7] text-[#858992] md:text-xs">
            Take control of your salary with smarter, simpler and more
            convenient automated financial management.
          </p>

          <div className="mt-7 flex items-center justify-center gap-7">
            <Link
              to="/register"
              className="rounded-lg bg-black px-6 py-3 text-[11px] font-medium text-white transition hover:bg-[#222]"
            >
              Get Started →
            </Link>

            <Link
              to="/login"
              className="text-[11px] font-medium text-[#292b30] transition hover:text-sky-600"
            >
              Login →
            </Link>
          </div>
        </div>

        <div className="relative z-10 mt-10 w-full max-w-[1100px] md:mt-12">
          <img
            src="/images/paysplit-laptop-hero.png"
            alt="PaySplit dashboard displayed on a laptop"
            className="mx-auto block h-auto w-full object-contain"
          />
        </div>
      </section>
    </main>
  )
}

export default Landing