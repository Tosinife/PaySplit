
function formatMoney(amountMinor = 0, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format((amountMinor || 0) / 100)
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

  const latestSalary = latestRun?.salary_amount_minor || 0
  const allocated = latestRun?.allocated_amount_minor || 0

  const totalWalletBalance = wallets.reduce(
    (total, wallet) => total + (wallet.balance_minor || 0),
    0
  )

  const allocationRate =
    latestSalary > 0
      ? Math.round((allocated / latestSalary) * 100)
      : 0

  const cards = [
    {
      label: 'Latest Salary Received',
      amount: formatMoney(latestSalary, currency),
      description: latestRun
        ? 'Based on your latest split run'
        : 'No salary payment recorded yet',
    },
    {
      label: 'Split Allocation',
      amount: formatMoney(allocated, currency),
      description: `${allocationRate}% of latest salary`,
    },
    {
      label: 'Total in Wallets',
      amount: formatMoney(totalWalletBalance, currency),
      description: `${wallets.length} active ${wallets.length === 1 ? 'wallet' : 'wallets'}`,
    },
    {
      label: 'Salary Account',
      amount: salaryAccount?.status
        ? salaryAccount.status.replaceAll('_', ' ')
        : 'Not provisioned',
      description: data?.salaryAccount?.demo_only
        ? 'Simulated account — cannot receive real transfers'
        : salaryAccount
          ? 'Salary account status'
          : 'Complete setup to provision an account',
      isStatus: true,
    },
  ]

  return (
    <section className="grid grid-cols-1 gap-4 px-6 py-5 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-2xl border border-gray-200 bg-white p-5"
        >
          <p className="text-sm text-gray-600">{card.label}</p>

          <h2 className={`mt-5 font-bold text-gray-950 ${
            card.isStatus ? 'text-xl capitalize' : 'text-2xl'
          }`}>
            {card.amount}
          </h2>

          <p className="mt-2 text-xs text-gray-500">
            {card.description}
          </p>
        </div>
      ))}
    </section>
  )
}

export default FinancialOverview
