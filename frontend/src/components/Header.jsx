import { PaysplitLogo } from '../components/PaysplitLogo'

function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-[#EFEFEF] bg-white px-4 sm:px-8">
      <div className="flex items-center gap-2">
        <PaysplitLogo className="h-5 w-5 text-[#0088FF]" slashColor="#FFFFFF" />
        <p className="text-sm font-bold tracking-tight text-[#000000]">
          PaySplit
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0088FF]/12 text-xs font-bold text-[#0088FF]">
          U
        </div>
      </div>
    </header>
  )
}

export default Header