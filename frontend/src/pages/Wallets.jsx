import { useEffect, useMemo, useState } from 'react'
import {
  Wallet as WalletIcon,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  LoaderCircle,
  ArrowUpRight,
  ArrowDownLeft,
  PiggyBank,
  Users,
  ChevronRight,
} from 'lucide-react'

import {
  getWallets,
  getSplitHistory,
  createWallet,
  updateWallet,
  deleteWallet,
  getBeneficiaries,
  createBeneficiary,
  updateBeneficiary,
  deleteBeneficiary,
} from '../services/api'

const formatMoney = (minor = 0) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(Number(minor || 0) / 100)

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-NG', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
}

const emptyWalletForm = {
  name: '',
  category: 'savings',
  target: '',
}

const emptyBeneficiaryForm = {
  account_holder_name: '',
  bank_name: '',
  bank_code: '',
  country_code: 'NG',
  currency: 'NGN',
}

const walletStyles = [
  {
    icon: 'bg-[#34C759]',
    card: 'bg-[#34C759]/8 border-[#34C759]/20',
    progress: 'bg-[#0088FF]',
  },
  {
    icon: 'bg-[#FF9638]',
    card: 'bg-[#FF9638]/8 border-[#FF9638]/20',
    progress: 'bg-[#0088FF]',
  },
  {
    icon: 'bg-[#0088FF]',
    card: 'bg-[#0088FF]/8 border-[#0088FF]/20',
    progress: 'bg-[#0088FF]',
  },
]

export default function Wallets() {
  const [activeTab, setActiveTab] = useState('wallets')

  const [wallets, setWallets] = useState([])
  const [splitRuns, setSplitRuns] = useState([])
  const [beneficiaries, setBeneficiaries] = useState([])

  const [loading, setLoading] = useState(true)
  const [beneficiariesLoading, setBeneficiariesLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [modalType, setModalType] = useState('wallet')
  const [editingItem, setEditingItem] = useState(null)

  const [walletForm, setWalletForm] = useState(emptyWalletForm)
  const [beneficiaryForm, setBeneficiaryForm] = useState(emptyBeneficiaryForm)

  const [search, setSearch] = useState('')
  const [activityFilter, setActivityFilter] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState(null)

  async function loadWallets() {
    try {
      setError('')

      const [walletData, historyData] = await Promise.all([
        getWallets(),
        getSplitHistory(),
      ])

      setWallets(walletData.wallets || [])
      setSplitRuns(historyData.runs || [])
    } catch (err) {
      setError(err.message || 'Could not load wallet data.')
    } finally {
      setLoading(false)
    }
  }

  async function loadBeneficiaries() {
    try {
      setBeneficiariesLoading(true)
      setError('')

      const data = await getBeneficiaries()
      setBeneficiaries(
        Array.isArray(data)
          ? data
          : data.beneficiaries || []
      )
    } catch (err) {
      setError(err.message || 'Could not load beneficiaries.')
    } finally {
      setBeneficiariesLoading(false)
    }
  }

  useEffect(() => {
    loadWallets()
  }, [])

  useEffect(() => {
    if (activeTab === 'beneficiaries') {
      loadBeneficiaries()
    }
  }, [activeTab])

  function openCreateWallet() {
    setEditingItem(null)
    setWalletForm(emptyWalletForm)
    setModalType('wallet')
    setModalOpen(true)
  }

  function openEditWallet(wallet) {
    setEditingItem(wallet)
    setWalletForm({
      name: wallet.name || '',
      category: wallet.category || 'savings',
      target:
        wallet.target_minor != null
          ? String(wallet.target_minor / 100)
          : '',
    })
    setModalType('wallet')
    setModalOpen(true)
  }

  function openCreateBeneficiary() {
    setEditingItem(null)
    setBeneficiaryForm(emptyBeneficiaryForm)
    setModalType('beneficiary')
    setModalOpen(true)
  }

  function openEditBeneficiary(beneficiary) {
    setEditingItem(beneficiary)
    setBeneficiaryForm({
      account_holder_name: beneficiary.account_holder_name || '',
      bank_name: beneficiary.bank_name || '',
      bank_code: beneficiary.bank_code || '',
      country_code: beneficiary.country_code || 'NG',
      currency: beneficiary.currency || 'NGN',
    })
    setModalType('beneficiary')
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingItem(null)
    setWalletForm(emptyWalletForm)
    setBeneficiaryForm(emptyBeneficiaryForm)
  }

  async function handleWalletSubmit(event) {
    event.preventDefault()

    if (!walletForm.name.trim()) {
      setError('Please enter a wallet name.')
      return
    }

    const targetAmount = walletForm.target.trim()
      ? Number(walletForm.target)
      : null

    if (
      targetAmount !== null &&
      (!Number.isFinite(targetAmount) || targetAmount <= 0)
    ) {
      setError('Enter a valid target amount greater than zero.')
      return
    }

    const walletData = {
      name: walletForm.name.trim(),
      category: walletForm.category,
      target_minor:
        targetAmount === null
          ? null
          : Math.round(targetAmount * 100),
      currency: 'NGN',
    }

    try {
      setSaving(true)
      setError('')
      setNotice('')

      if (editingItem) {
        await updateWallet(editingItem.id, walletData)
        setNotice('Wallet updated successfully.')
      } else {
        await createWallet(walletData)
        setNotice('Wallet created successfully.')
      }

      closeModal()
      await loadWallets()
    } catch (err) {
      setError(err.message || 'Could not save wallet.')
    } finally {
      setSaving(false)
    }
  }

  async function handleBeneficiarySubmit(event) {
    event.preventDefault()

    if (
      !beneficiaryForm.account_holder_name.trim() ||
      !beneficiaryForm.bank_name.trim() ||
      !beneficiaryForm.bank_code.trim()
    ) {
      setError('Please complete the beneficiary details.')
      return
    }

    const payload = {
      account_holder_name: beneficiaryForm.account_holder_name.trim(),
      bank_name: beneficiaryForm.bank_name.trim(),
      bank_code: beneficiaryForm.bank_code.trim(),
      country_code: beneficiaryForm.country_code.trim().toUpperCase(),
      currency: beneficiaryForm.currency.trim().toUpperCase(),
    }

    try {
      setSaving(true)
      setError('')
      setNotice('')

      if (editingItem) {
        await updateBeneficiary(editingItem.id, payload)
        setNotice('Beneficiary updated successfully.')
      } else {
        await createBeneficiary(payload)
        setNotice('Beneficiary added successfully.')
      }

      closeModal()
      await loadBeneficiaries()
    } catch (err) {
      setError(err.message || 'Could not save beneficiary.')
    } finally {
      setSaving(false)
    }
  }

  function handleDeleteWallet(wallet) {
    setDeleteTarget({
      type: 'wallet',
      id: wallet.id,
      name: wallet.name,
    })
  }

  function handleDeleteBeneficiary(beneficiary) {
    setDeleteTarget({
      type: 'beneficiary',
      id: beneficiary.id,
      name: beneficiary.account_holder_name || 'this beneficiary',
    })
  }

  async function confirmDelete() {
    if (!deleteTarget) return

    try {
      setError('')
      setNotice('')

      if (deleteTarget.type === 'wallet') {
        await deleteWallet(deleteTarget.id)
        setNotice('Wallet deleted successfully.')
        setDeleteTarget(null)
        await loadWallets()
      } else {
        await deleteBeneficiary(deleteTarget.id)
        setNotice('Beneficiary deleted successfully.')
        setDeleteTarget(null)
        await loadBeneficiaries()
      }
    } catch (err) {
      setError(err.message || 'Could not delete item.')
      setDeleteTarget(null)
    }
  }

  const totalBalance = wallets.reduce(
    (total, wallet) => total + Number(wallet.balance_minor || 0),
    0
  )

  const activityRows = useMemo(() => {
    const rows = []

    splitRuns.forEach((run, index) => {
      const reference = run.id ? `SPL-${run.id}` : `SPL-${index + 1}`
      const date = run.created_at || run.processed_at
      const status = run.status || 'Recorded'

      const salaryAmount = Number(run.salary_amount_minor || 0)
      const allocatedAmount = Number(run.allocated_amount_minor || 0)

      if (salaryAmount > 0) {
        rows.push({
          id: `${reference}-in`,
          reference,
          destination: 'Salary received',
          category: 'Salary',
          date,
          status,
          amount: salaryAmount,
          direction: 'in',
        })
      }

      if (allocatedAmount > 0) {
        rows.push({
          id: `${reference}-out`,
          reference,
          destination: 'Wallet allocation',
          category: 'Split',
          date,
          status,
          amount: allocatedAmount,
          direction: 'out',
        })
      }
    })

    return rows
  }, [splitRuns])

  const filteredActivity = activityRows.filter((item) => {
    const matchesSearch = [
      item.reference,
      item.destination,
      item.category,
      item.status,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesFilter =
      activityFilter === 'all' ||
      item.direction === activityFilter

    return matchesSearch && matchesFilter
  })

  const filteredBeneficiaries = beneficiaries.filter((item) =>
    [
      item.account_holder_name,
      item.bank_name,
      item.bank_code,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-[#F7F7F7] px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">
        {/* Page heading */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs text-[#767676]">
              <span className="font-medium text-[#0088FF]">Dashboard</span>
              <ChevronRight size={12} />
              <span className="font-semibold text-[#111827]">Destinations</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
              Destinations
            </h1>
          </div>

          <div className="rounded-2xl border border-[#EFEFEF] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <p className="text-[11px] font-medium text-[#767676]">
              Total Wallet Balance
            </p>
            <p className="mt-0.5 text-base font-bold text-[#0088FF]">
              {loading ? '—' : formatMoney(totalBalance)}
            </p>
          </div>
        </div>

        {/* Tabs and action */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-[#EFEFEF] bg-white p-1 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <button
              type="button"
              onClick={() => {
                setActiveTab('wallets')
                setSearch('')
                setError('')
                setNotice('')
              }}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'wallets'
                  ? 'bg-[#0088FF] text-white'
                  : 'text-[#555555] hover:text-[#111827]'
              }`}
            >
              Wallets
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('beneficiaries')
                setSearch('')
                setError('')
                setNotice('')
              }}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'beneficiaries'
                  ? 'bg-[#0088FF] text-white'
                  : 'text-[#555555] hover:text-[#111827]'
              }`}
            >
              Beneficiaries
            </button>
          </div>

          {activeTab === 'wallets' ? (
            <button
              type="button"
              onClick={openCreateWallet}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0088FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] sm:text-sm"
            >
              <Plus size={17} />
              Create Wallet
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateBeneficiary}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0088FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] sm:text-sm"
            >
              <Plus size={17} />
              Add Beneficiary
            </button>
          )}
        </div>

        {/* Feedback */}
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 px-4 py-3 text-xs font-medium text-[#C9211A] sm:text-sm">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="rounded-lg p-1 hover:bg-[#FF3830]/10"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 px-4 py-3 text-xs font-medium text-[#238A3E] sm:text-sm">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="rounded-lg p-1 hover:bg-[#34C759]/10"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {activeTab === 'wallets' ? (
          <>
            {/* Wallet cards */}
            {loading ? (
              <div className="flex justify-center rounded-2xl border border-[#EFEFEF] bg-white py-16">
                <LoaderCircle className="animate-spin text-[#0088FF]" size={28} />
              </div>
            ) : wallets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white px-6 py-14 text-center">
                <WalletIcon className="mx-auto mb-3 text-[#767676]" size={38} />
                <h2 className="font-semibold text-[#111827]">No wallets yet</h2>
                <p className="mt-2 text-sm text-[#767676]">
                  Create your first wallet to start organising your money.
                </p>
                <button
                  type="button"
                  onClick={openCreateWallet}
                  className="mt-5 rounded-xl bg-[#0088FF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#007CE8]"
                >
                  Create Wallet
                </button>
              </div>
            ) : (
              <div className="mb-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {wallets.map((wallet, index) => {
                  const style = walletStyles[index % walletStyles.length]
                  const balance = Number(wallet.balance_minor || 0)
                  const target = Number(wallet.target_minor || 0)
                  const progress =
                    target > 0
                      ? Math.min((balance / target) * 100, 100)
                      : 0

                  return (
                    <div
                      key={wallet.id}
                      className={`rounded-2xl border p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${style.card}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`rounded-xl p-3 text-white ${style.icon}`}>
                            <WalletIcon size={21} />
                          </div>
                          <div className="min-w-0">
                            <h2 className="truncate font-semibold text-[#111827]">
                              {wallet.name}
                            </h2>
                            <p className="mt-0.5 text-xs capitalize text-[#767676]">
                              {wallet.category || 'Wallet'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => openEditWallet(wallet)}
                            title="Edit wallet"
                            className="rounded-lg p-1.5 text-[#555555] transition hover:bg-white/80 hover:text-[#111827]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWallet(wallet)}
                            title="Delete wallet"
                            className="rounded-lg p-1.5 text-[#555555] transition hover:bg-white/80 hover:text-[#C9211A]"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#767676]">Balance</p>
                          <p className="mt-1 text-xl font-bold text-[#000000]">
                            {formatMoney(balance)}
                          </p>
                        </div>
                        {target > 0 && (
                          <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#111827]">
                            {Math.round(progress)}%
                          </span>
                        )}
                      </div>

                      <div className="mt-4">
                        <div className="mb-2 flex justify-between text-[11px] text-[#767676]">
                          <span>
                            Target: {target > 0 ? formatMoney(target) : 'Not set'}
                          </span>
                          {target > 0 && <span>{Math.round(progress)}%</span>}
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white">
                          <div
                            className={`h-full rounded-full ${style.progress}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-black/5 pt-3">
                        <span className="text-[11px] text-[#767676]">
                          Created: {formatDate(wallet.created_at)}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditWallet(wallet)}
                          className="text-xs font-semibold text-[#0088FF] transition hover:text-[#006FD1]"
                        >
                          View wallet <span aria-hidden="true">→</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Activity */}
            <section className="overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex flex-col gap-4 border-b border-[#EFEFEF] px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-semibold text-[#111827]">
                    All Wallet Activity
                  </h2>
                  <p className="mt-1 text-xs text-[#767676]">
                    Salary receipts and recorded wallet allocations.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[180px] flex-1 md:flex-none">
                    <Search
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#767676]"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search"
                      className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] py-2 pl-9 pr-3 text-xs text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                    />
                  </div>

                  <div className="flex rounded-xl border border-[#EFEFEF] bg-[#F7F7F7] p-1">
                    {[
                      { value: 'all', label: 'All' },
                      { value: 'in', label: 'Money in' },
                      { value: 'out', label: 'Money out' },
                    ].map((filter) => (
                      <button
                        key={filter.value}
                        type="button"
                        onClick={() => setActivityFilter(filter.value)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                          activityFilter === filter.value
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#767676] hover:text-[#111827]'
                        }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center py-12">
                  <LoaderCircle className="animate-spin text-[#0088FF]" size={24} />
                </div>
              ) : filteredActivity.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <PiggyBank className="mx-auto mb-3 text-[#767676]/60" size={32} />
                  <p className="text-sm font-medium text-[#111827]">
                    No wallet activity found
                  </p>
                  <p className="mt-1 text-xs text-[#767676]">
                    Activity will appear here when salary payments and splits are recorded.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-wide text-[#767676]">
                      <tr>
                        <th className="px-5 py-3">Reference</th>
                        <th className="px-5 py-3">Destination</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Amount</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5F5F5]">
                      {filteredActivity.map((item) => (
                        <tr key={item.id} className="transition hover:bg-[#FBFBFB]">
                          <td className="px-5 py-4 text-xs font-medium text-[#111827]">
                            {item.reference}
                          </td>
                          <td className="px-5 py-4 text-xs text-[#555555]">
                            {item.destination}
                          </td>
                          <td className="px-5 py-4 text-xs text-[#555555]">
                            {item.category}
                          </td>
                          <td className="px-5 py-4 text-xs text-[#555555]">
                            {formatDate(item.date)}
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-[#34C759]/12 px-2.5 py-1 text-[11px] font-medium text-[#238A3E]">
                              {item.status}
                            </span>
                          </td>
                          <td
                            className={`px-5 py-4 text-right text-xs font-bold ${
                              item.direction === 'in'
                                ? 'text-[#238A3E]'
                                : 'text-[#0088FF]'
                            }`}
                          >
                            <span className="inline-flex items-center justify-end gap-1">
                              {item.direction === 'in' ? (
                                <ArrowDownLeft size={14} />
                              ) : (
                                <ArrowUpRight size={14} />
                              )}
                              {formatMoney(item.amount)}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right text-[#767676]">
                            <ChevronRight size={16} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-[#EFEFEF] px-5 py-4 text-xs text-[#767676]">
                Showing {filteredActivity.length} of {activityRows.length} activity entries
              </div>
            </section>
          </>
        ) : (
          /* Beneficiaries */
          <section className="overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="border-b border-[#EFEFEF] px-5 py-5">
              <h2 className="font-semibold text-[#111827]">Beneficiaries</h2>
              <p className="mt-1 text-xs text-[#767676]">
                Manage your saved payout beneficiaries.
              </p>
            </div>

            <div className="border-b border-[#EFEFEF] p-4">
              <div className="relative max-w-sm">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#767676]"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search beneficiaries..."
                  className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] py-2 pl-9 pr-3 text-xs text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                />
              </div>
            </div>

            {beneficiariesLoading ? (
              <div className="flex justify-center py-12">
                <LoaderCircle className="animate-spin text-[#0088FF]" size={24} />
              </div>
            ) : filteredBeneficiaries.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <Users className="mx-auto mb-3 text-[#767676]/60" size={32} />
                <p className="text-sm font-medium text-[#111827]">
                  No beneficiaries found
                </p>
                <p className="mt-1 text-xs text-[#767676]">
                  Add a payout beneficiary to use in your split rules.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-[#FBFBFB] text-[11px] font-semibold uppercase tracking-wide text-[#767676]">
                    <tr>
                      <th className="px-5 py-3">Account Holder</th>
                      <th className="px-5 py-3">Bank Name</th>
                      <th className="px-5 py-3">Bank Code</th>
                      <th className="px-5 py-3">Currency</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F5F5]">
                    {filteredBeneficiaries.map((beneficiary) => (
                      <tr
                        key={beneficiary.id}
                        className="transition hover:bg-[#FBFBFB]"
                      >
                        <td className="px-5 py-4 text-xs font-semibold text-[#111827] sm:text-sm">
                          {beneficiary.account_holder_name}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#555555]">
                          {beneficiary.bank_name}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#555555]">
                          {beneficiary.bank_code}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#555555]">
                          {beneficiary.currency || 'NGN'}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditBeneficiary(beneficiary)}
                              title="Edit beneficiary"
                              className="rounded-lg p-1.5 text-[#555555] transition hover:bg-[#F2F2F2] hover:text-[#111827]"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBeneficiary(beneficiary)}
                              title="Delete beneficiary"
                              className="rounded-lg p-1.5 text-[#555555] transition hover:bg-[#FF3830]/10 hover:text-[#C9211A]"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Create / Edit Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-8">
            <div className="w-full max-w-md rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
              <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-4">
                <h2 className="text-lg font-bold text-[#000000]">
                  {modalType === 'wallet'
                    ? editingItem
                      ? 'Edit Wallet'
                      : 'Create Wallet'
                    : editingItem
                    ? 'Edit Beneficiary'
                    : 'Add Beneficiary'}
                </h2>
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg p-1 text-[#767676] hover:bg-[#F7F7F7] hover:text-[#111827]"
                >
                  <X size={18} />
                </button>
              </div>

              {modalType === 'wallet' ? (
                <form onSubmit={handleWalletSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                      Wallet Name
                    </label>
                    <input
                      value={walletForm.name}
                      onChange={(e) =>
                        setWalletForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="e.g., Emergency Fund"
                      required
                      className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                      Category
                    </label>
                    <select
                      value={walletForm.category}
                      onChange={(e) =>
                        setWalletForm((prev) => ({
                          ...prev,
                          category: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                    >
                      <option value="savings">Savings</option>
                      <option value="bills">Bills</option>
                      <option value="investments">Investments</option>
                      <option value="spending">Spending</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                      Target Amount (NGN, optional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={walletForm.target}
                      onChange={(e) =>
                        setWalletForm((prev) => ({
                          ...prev,
                          target: e.target.value,
                        }))
                      }
                      placeholder="e.g., 500000"
                      className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-xl border border-[#EFEFEF] bg-white px-4 py-2.5 text-xs font-semibold text-[#555555] hover:bg-[#F7F7F7]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-[#0088FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : 'Save Wallet'}
                    </button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={handleBeneficiarySubmit}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                      Account Holder Name
                    </label>
                    <input
                      value={beneficiaryForm.account_holder_name}
                      onChange={(e) =>
                        setBeneficiaryForm((prev) => ({
                          ...prev,
                          account_holder_name: e.target.value,
                        }))
                      }
                      placeholder="Full name"
                      required
                      className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Bank Name
                      </label>
                      <input
                        value={beneficiaryForm.bank_name}
                        onChange={(e) =>
                          setBeneficiaryForm((prev) => ({
                            ...prev,
                            bank_name: e.target.value,
                          }))
                        }
                        placeholder="e.g., GTBank"
                        required
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Bank Code
                      </label>
                      <input
                        value={beneficiaryForm.bank_code}
                        onChange={(e) =>
                          setBeneficiaryForm((prev) => ({
                            ...prev,
                            bank_code: e.target.value,
                          }))
                        }
                        placeholder="e.g., 058"
                        required
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Country Code
                      </label>
                      <input
                        value={beneficiaryForm.country_code}
                        onChange={(e) =>
                          setBeneficiaryForm((prev) => ({
                            ...prev,
                            country_code: e.target.value,
                          }))
                        }
                        maxLength={2}
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                        Currency
                      </label>
                      <input
                        value={beneficiaryForm.currency}
                        onChange={(e) =>
                          setBeneficiaryForm((prev) => ({
                            ...prev,
                            currency: e.target.value,
                          }))
                        }
                        maxLength={3}
                        className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-3.5 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-xl border border-[#EFEFEF] bg-white px-4 py-2.5 text-xs font-semibold text-[#555555] hover:bg-[#F7F7F7]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-[#0088FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : 'Save Beneficiary'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-8">
            <div className="w-full max-w-sm rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
              <h2 className="text-lg font-bold text-[#000000]">
                Confirm Deletion
              </h2>
              <p className="mt-2 text-xs leading-5 text-[#767676] sm:text-sm">
                Are you sure you want to delete{' '}
                <span className="font-semibold text-[#111827]">
                  {deleteTarget.name}
                </span>
                ? This action cannot be undone.
              </p>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-[#EFEFEF] bg-white px-4 py-2 text-xs font-semibold text-[#555555] hover:bg-[#F7F7F7]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="rounded-xl bg-[#FF3830] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#C9211A]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}