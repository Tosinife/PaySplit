
function formatMoney(amountMinor = 0, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format((Number(amountMinor) || 0) / 100)
}

function formatDate(value) {
  if (!value) return 'Not scheduled'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Not scheduled'

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function FinancialOverview({ data }) {
  const wallets = data?.wallets || []
  const runs = data?.runs || []
  const salaryAccount = data?.salaryAccount?.salary_account

  const latestRun = runs[0]

  const currency =
    latestRun?.currency ||
    salaryAccount?.currency ||
    wallets[0]?.currency ||
    'NGN'

  const salaryBalance = salaryAccount?.balance_minor ?? 0
  const allocated = latestRun?.allocated_amount_minor || 0

  const totalWalletBalance = wallets.reduce(
    (total, wallet) => total + (Number(wallet.balance_minor) || 0),
    0
  )

  const allocationRate =
    latestRun?.salary_amount_minor > 0
      ? Math.round(
          (allocated / latestRun.salary_amount_minor) * 100
        )
      : 0

  const nextSplitDate =
    salaryAccount?.next_split_date ||
    latestRun?.next_split_date ||
    null

  const cards = [
    {
      label: 'Salary Account Balance',
      amount: formatMoney(salaryBalance, currency),
      description: salaryAccount
        ? 'Your salary account'
        : 'Salary account not provisioned',
      link: 'View Account Details',
      to: '/settings',
    },
    {
      label: 'Split Allocation',
      amount: formatMoney(allocated, currency),
      description: `${allocationRate}% of latest salary`,
      link: 'View split details',
      to: '/split-rules',
    },
    {
      label: 'Total in Wallets',
      amount: formatMoney(totalWalletBalance, currency),
      description: `${wallets.length} active ${wallets.length === 1 ? 'wallet' : 'wallets'}`,
      link: 'View wallets',
      to: '/wallets',
    },
    {
      label: 'Expected Next Split Run',
      amount: formatDate(nextSplitDate),
      description: 'Next status',
      status: salaryAccount?.status || 'Not scheduled',
      isDate: true,
      to: '/split-rules',
    },
  ]

  return (
    <section className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4 lg:px-8">
      {cards.map((card) => (
        <div
          key={card.label}
          className="min-w-0 rounded-xl border border-[#eee9e1] bg-[#fffdf9] px-4 py-4 transition hover:shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-[#777982]">
              {card.label}
            </p>
            <span className="text-gray-400">›</span>
          </div>

          <h2
            className={`mt-3 truncate font-bold tracking-tight text-[#17191d] ${
              card.isDate ? 'text-lg' : 'text-xl sm:text-2xl'
            }`}
          >
            {card.amount}
          </h2>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] text-[#858992]">
              {card.description}
            </p>

            {card.status && (
              <span className="rounded-full bg-[#f8eeee] px-2 py-1 text-[9px] capitalize text-[#a34b4b]">
                {card.status.replaceAll('_', ' ')}
              </span>
            )}
          </div>

          {card.link && (
            <a
              href={card.to}
              className="mt-3 inline-block text-[10px] font-medium text-sky-600 hover:text-sky-800"
            >
              {card.link}
            </a>
          )}
        </div>
      ))}
    </section>
  )
}

export default FinancialOverview
