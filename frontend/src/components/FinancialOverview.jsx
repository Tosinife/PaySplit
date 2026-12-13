import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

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
      description: 'Fund Status',
      status: salaryAccount?.status || 'Not scheduled',
      isDate: true,
      to: '/split-rules',
    },
  ]

  return (
    <section className="grid grid-cols-1 gap-3.5 px-4 py-4 sm:grid-cols-2 sm:px-6 xl:grid-cols-4 lg:px-8">
      {cards.map((card) => (
        <div
          key={card.label}
          className="min-w-0 rounded-2xl border border-[#EFEFEF] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-[#E2E8F0] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-medium text-[#767676]">
              {card.label}
            </p>
            <ChevronRight size={15} className="shrink-0 text-[#767676]" />
          </div>

          <h2
            className={`mt-3 truncate font-bold tracking-tight text-[#000000] ${
              card.isDate ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {card.amount}
          </h2>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[#767676]">
              {card.description}
            </p>

            {card.status && (
              <span className="rounded-full bg-[#FF3830]/12 px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#C9211A]">
                {card.status.replaceAll('_', ' ')}
              </span>
            )}
          </div>

          {card.link && (
            <Link
              to={card.to}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
            >
              {card.link}
            </Link>
          )}
        </div>
      ))}
    </section>
  )
}

export default FinancialOverview