function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-[#E2E8F0] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-medium text-[#767676] sm:text-sm">
          {title}
        </p>

        {Icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
            <Icon size={18} strokeWidth={2} />
          </div>
        )}
      </div>

      <h2 className="mt-3.5 truncate text-xl font-bold tracking-tight text-[#000000] sm:text-2xl">
        {value}
      </h2>

      {description && (
        <p className="mt-1.5 text-xs text-[#767676]">
          {description}
        </p>
      )}
    </div>
  )
}

export default StatCard