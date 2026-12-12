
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
  { icon: 'bg-emerald-600', card: 'bg-[#F0FAF4]', progress: 'bg-gray-900' },
  { icon: 'bg-orange-600', card: 'bg-[#FFF5F0]', progress: 'bg-gray-900' },
  { icon: 'bg-violet-600', card: 'bg-[#F7F1FF]', progress: 'bg-gray-900' },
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
      target: wallet.target_minor != null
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
      target_minor: targetAmount === null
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
    <div className="min-h-screen bg-[#F8F9FB] px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Page heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Destinations
          </h1>
          <p className="mt-1 text-xs text-gray-400">
            <span className="text-sky-600">Dashboard</span>
            <ChevronRight className="mx-1 inline" size={12} />
            Destinations
          </p>
        </div>

        {/* Tabs and action */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('wallets')
                setSearch('')
                setError('')
                setNotice('')
              }}
              className={`rounded-full px-5 py-2 text-sm font-semibold ${
                activeTab === 'wallets'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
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
              className={`rounded-full px-5 py-2 text-sm font-semibold ${
                activeTab === 'beneficiaries'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Beneficiaries
            </button>
          </div>

          {activeTab === 'wallets' ? (
            <button
              type="button"
              onClick={openCreateWallet}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
            >
              <Plus size={17} />
              Create Wallet
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateBeneficiary}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
            >
              <Plus size={17} />
              Add Beneficiary
            </button>
          )}
        </div>

        {/* Feedback */}
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button type="button" onClick={() => setError('')}>
              <X size={17} />
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
            <button type="button" onClick={() => setNotice('')}>
              <X size={17} />
            </button>
          </div>
        )}

        {activeTab === 'wallets' ? (
          <>
            {/* Wallet cards */}
            {loading ? (
              <div className="flex justify-center rounded-xl bg-white py-16">
                <LoaderCircle className="animate-spin text-sky-600" size={28} />
              </div>
            ) : wallets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
                <WalletIcon className="mx-auto mb-3 text-gray-400" size={38} />
                <h2 className="font-semibold text-gray-900">No wallets yet</h2>
                <p className="mt-2 text-sm text-gray-500">
                  Create your first wallet to start organising your money.
                </p>
                <button
                  type="button"
                  onClick={openCreateWallet}
                  className="mt-5 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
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
                  const progress = target > 0
                    ? Math.min((balance / target) * 100, 100)
                    : 0

                  return (
                    <div
                      key={wallet.id}
                      className={`rounded-xl border border-white p-5 shadow-sm ${style.card}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`rounded-lg p-3 text-white ${style.icon}`}>
                            <WalletIcon size={21} />
                          </div>
                          <div className="min-w-0">
                            <h2 className="truncate font-semibold text-gray-900">
                              {wallet.name}
                            </h2>
                            <p className="mt-0.5 text-xs capitalize text-gray-500">
                              {wallet.category || 'Wallet'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => openEditWallet(wallet)}
                            title="Edit wallet"
                            className="rounded-md p-1.5 text-gray-500 hover:bg-white/70"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWallet(wallet)}
                            title="Delete wallet"
                            className="rounded-md p-1.5 text-gray-500 hover:bg-white/70"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-gray-500">Balance</p>
                          <p className="mt-1 text-xl font-bold text-gray-900">
                            {formatMoney(balance)}
                          </p>
                        </div>
                        {target > 0 && (
                          <span className="text-sm font-semibold text-gray-700">
                            {Math.round(progress)}%
                          </span>
                        )}
                      </div>

                      <div className="mt-4">
                        <div className="mb-2 flex justify-between text-[11px] text-gray-500">
                          <span>Target: {target > 0 ? formatMoney(target) : 'Not set'}</span>
                          {target > 0 && <span>{Math.round(progress)}%</span>}
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/80">
                          <div
                            className={`h-full rounded-full ${style.progress}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-gray-200/60 pt-3">
                        <span className="text-[11px] text-gray-500">
                          Created: {formatDate(wallet.created_at)}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditWallet(wallet)}
                          className="text-xs font-semibold text-gray-800 hover:text-sky-700"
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
            <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-gray-100 px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    All Wallet Activity
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Salary receipts and recorded wallet allocations.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[180px] flex-1 md:flex-none">
                    <Search
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search"
                      className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="flex rounded-lg bg-gray-100 p-1">
                    {[
                      { value: 'all', label: 'All' },
                      { value: 'in', label: 'Money in' },
                      { value: 'out', label: 'Money out' },
                    ].map((filter) => (
                      <button
                        key={filter.value}
                        type="button"
                        onClick={() => setActivityFilter(filter.value)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                          activityFilter === filter.value
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500'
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
                  <LoaderCircle className="animate-spin text-sky-600" size={24} />
                </div>
              ) : filteredActivity.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <PiggyBank className="mx-auto mb-3 text-gray-300" size={32} />
                  <p className="text-sm font-medium text-gray-700">
                    No wallet activity found
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Activity will appear here when salary payments and splits are recorded.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Reference</th>
                        <th className="px-5 py-3 font-medium">Destination</th>
                        <th className="px-5 py-3 font-medium">Category</th>
                        <th className="px-5 py-3 font-medium">Date</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 text-right font-medium">Amount</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredActivity.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-5 py-4 text-xs font-medium text-gray-700">
                            {item.reference}
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-700">
                            {item.destination}
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-600">
                            {item.category}
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-600">
                            {formatDate(item.date)}
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                              {item.status}
                            </span>
                          </td>
                          <td className={`px-5 py-4 text-right text-xs font-semibold ${
                            item.direction === 'in' ? 'text-emerald-600' : 'text-gray-800'
                          }`}>
                            <span className="inline-flex items-center justify-end gap-1">
                              {item.direction === 'in'
                                ? <ArrowDownLeft size={14} />
                                : <ArrowUpRight size={14} />}
                              {formatMoney(item.amount)}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right text-gray-400">
                            <ChevronRight size={16} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-gray-100 px-5 py-4 text-xs text-gray-400">
                Showing {filteredActivity.length} of {activityRows.length} activity entries
              </div>
            </section>
          </>
        ) : (
          /* Beneficiaries */
          <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-5">
              <h2 className="font-semibold text-gray-900">Beneficiaries</h2>
              <p className="mt-1 text-xs text-gray-500">
                Manage your saved payout beneficiaries.
              </p>
            </div>

            <div className="border-b border-gray-100 p-4">
              <div className="relative max-w-sm">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search beneficiaries"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {beneficiariesLoading ? (
              <div className="flex justify-center py-16">
                <LoaderCircle className="animate-spin text-sky-600" size={26} />
              </div>
            ) : filteredBeneficiaries.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Users className="mx-auto mb-3 text-gray-300" size={38} />
                <h3 className="font-semibold text-gray-800">
                  No beneficiaries found
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Add a beneficiary to save a payout destination.
                </p>
                <button
                  type="button"
                  onClick={openCreateBeneficiary}
                  className="mt-5 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  Add Beneficiary
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Beneficiary</th>
                      <th className="px-5 py-3 font-medium">Bank</th>
                      <th className="px-5 py-3 font-medium">Account details</th>
                      <th className="px-5 py-3 font-medium">Currency</th>
                      <th className="px-5 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredBeneficiaries.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4 font-medium text-gray-800">
                          {item.account_holder_name || '—'}
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          {item.bank_name || '—'}
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          {item.masked_account_number ||
                            item.account_number_masked ||
                            'Not linked'}
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          {item.currency || 'NGN'}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              title="Edit beneficiary"
                              onClick={() => openEditBeneficiary(item)}
                              className="rounded-md p-2 text-gray-500 hover:bg-sky-50 hover:text-sky-600"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              title="Delete beneficiary"
                              onClick={() => handleDeleteBeneficiary(item)}
                              className="rounded-md p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={16} />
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
      </div>

      {/* Create / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {modalType === 'wallet'
                    ? editingItem ? 'Edit Wallet' : 'Create Wallet'
                    : editingItem ? 'Edit Beneficiary' : 'Add Beneficiary'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {modalType === 'wallet'
                    ? 'Set up a destination for your money.'
                    : 'Enter the beneficiary details supported by PaySplit.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={19} />
              </button>
            </div>

            {modalType === 'wallet' ? (
              <form onSubmit={handleWalletSubmit} className="space-y-5">
                <label className="block text-sm font-medium text-gray-700">
                  Wallet name
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={walletForm.name}
                    onChange={(event) =>
                      setWalletForm({ ...walletForm, name: event.target.value })
                    }
                    placeholder="e.g. Emergency Fund"
                    className="mt-2 w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </label>

                <label className="block text-sm font-medium text-gray-700">
                  Category
                  <select
                    value={walletForm.category}
                    onChange={(event) =>
                      setWalletForm({ ...walletForm, category: event.target.value })
                    }
                    className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-sky-500"
                  >
                    <option value="savings">Savings</option>
                    <option value="emergency">Emergency</option>
                    <option value="bills">Bills</option>
                    <option value="investment">Investment</option>
                    <option value="personal">Personal</option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label className="block text-sm font-medium text-gray-700">
                  Target amount (₦)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={walletForm.target}
                    onChange={(event) =>
                      setWalletForm({ ...walletForm, target: event.target.value })
                    }
                    placeholder="e.g. 500000"
                    className="mt-2 w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-sky-500"
                  />
                  <span className="mt-1 block text-xs font-normal text-gray-400">
                    Optional. Leave blank if you do not have a target.
                  </span>
                </label>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                  >
                    {saving && <LoaderCircle size={16} className="animate-spin" />}
                    {editingItem ? 'Save Changes' : 'Create Wallet'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleBeneficiarySubmit} className="space-y-5">
                <label className="block text-sm font-medium text-gray-700">
                  Account holder name
                  <input
                    required
                    value={beneficiaryForm.account_holder_name}
                    onChange={(event) =>
                      setBeneficiaryForm({
                        ...beneficiaryForm,
                        account_holder_name: event.target.value,
                      })
                    }
                    placeholder="Full name"
                    className="mt-2 w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </label>

                <label className="block text-sm font-medium text-gray-700">
                  Bank name
                  <input
                    required
                    value={beneficiaryForm.bank_name}
                    onChange={(event) =>
                      setBeneficiaryForm({
                        ...beneficiaryForm,
                        bank_name: event.target.value,
                      })
                    }
                    placeholder="Bank name"
                    className="mt-2 w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </label>

                <label className="block text-sm font-medium text-gray-700">
                  Bank code
                  <input
                    required
                    value={beneficiaryForm.bank_code}
                    onChange={(event) =>
                      setBeneficiaryForm({
                        ...beneficiaryForm,
                        bank_code: event.target.value,
                      })
                    }
                    placeholder="Bank code"
                    className="mt-2 w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-sky-500"
                  />
                </label>

                <div className="grid grid-cols-2 gap-4">
                  <label className="block text-sm font-medium text-gray-700">
                    Country code
                    <input
                      required
                      value={beneficiaryForm.country_code}
                      onChange={(event) =>
                        setBeneficiaryForm({
                          ...beneficiaryForm,
                          country_code: event.target.value,
                        })
                      }
                      className="mt-2 w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-sky-500"
                    />
                  </label>

                  <label className="block text-sm font-medium text-gray-700">
                    Currency
                    <input
                      required
                      value={beneficiaryForm.currency}
                      onChange={(event) =>
                        setBeneficiaryForm({
                          ...beneficiaryForm,
                          currency: event.target.value,
                        })
                      }
                      className="mt-2 w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-sky-500"
                    />
                  </label>
                </div>

                <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  Account number entry is not available in the current backend API.
                  This form saves only the beneficiary fields currently supported.
                </p>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                  >
                    {saving && <LoaderCircle size={16} className="animate-spin" />}
                    {editingItem ? 'Save Changes' : 'Add Beneficiary'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Confirm deletion
              </h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close confirmation"
              >
                <X size={19} />
              </button>
            </div>

            <p className="text-sm leading-6 text-gray-600">
              Are you sure you want to delete{' '}
              <strong>{deleteTarget.name}</strong>? This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
