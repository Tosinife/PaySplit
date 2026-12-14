
import { useEffect, useState } from 'react'
import {
  Plus,
  ArrowUpDown,
  Pencil,
  Trash2,
  Pause,
  Play,
  X,
  LoaderCircle,
  Wallet,
  Users,
  SlidersHorizontal,
  CheckCircle2,
} from 'lucide-react'

import {
  apiRequest,
  getSplitRules,
  getWallets,
  getBeneficiaries,
} from '../services/api'

const money = (minor = 0) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(Number(minor || 0) / 100)

const emptyForm = {
  ruleName: '',
  destination: '',
  allocationType: 'fixed',
  amount: '',
  priority: 1,
  status: 'draft',
}

const isRuleActive = (rule) =>
  rule.status ? rule.status === 'active' : Boolean(rule.is_active)

const getRuleStatus = (rule) =>
  rule.status || (rule.is_active ? 'active' : 'paused')

export default function SplitRules() {
  const [rules, setRules] = useState([])
  const [wallets, setWallets] = useState([])
  const [beneficiaries, setBeneficiaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activating, setActivating] = useState(false)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRule, setEditingRule] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [filter, setFilter] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [activationTarget, setActivationTarget] = useState(null)

  async function loadData() {
    setLoading(true)
    setError('')

    const results = await Promise.allSettled([
      getSplitRules(),
      getWallets(),
      getBeneficiaries(),
    ])

    if (results[0].status === 'fulfilled') {
      setRules(results[0].value.rules || [])
    } else {
      setError(results[0].reason?.message || 'Could not load split rules.')
    }

    if (results[1].status === 'fulfilled') {
      setWallets(results[1].value.wallets || [])
    }

    if (results[2].status === 'fulfilled') {
      setBeneficiaries(results[2].value.beneficiaries || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  function getDestination(rule) {
    if (rule.destination_type === 'wallet') {
      return wallets.find(
        (wallet) => String(wallet.id) === String(rule.wallet_id)
      )
    }

    return beneficiaries.find(
      (beneficiary) =>
        String(beneficiary.id) === String(rule.beneficiary_id)
    )
  }

  function getDestinationName(rule) {
    const destination = getDestination(rule)

    if (!destination) {
      return rule.destination_type === 'wallet'
        ? 'Wallet destination'
        : 'Beneficiary destination'
    }

    return rule.destination_type === 'wallet'
      ? destination.name
      : destination.account_holder_name
  }

  function openCreateModal() {
    setEditingRule(null)
    setForm(emptyForm)
    setError('')
    setModalOpen(true)
  }

  function openEditModal(rule) {
    const destinationId =
      rule.destination_type === 'wallet'
        ? rule.wallet_id
        : rule.beneficiary_id

    setEditingRule(rule)

    setForm({
      ruleName: rule.rule_name || '',
      destination: `${rule.destination_type}:${destinationId}`,
      allocationType: rule.allocation_type || 'fixed',
      amount:
        rule.allocation_type === 'percentage'
          ? String(rule.percentage ?? '')
          : String(Number(rule.amount_minor || 0) / 100 || ''),
      priority: Number(rule.priority || 1),
      status: getRuleStatus(rule),
    })

    setError('')
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingRule(null)
    setForm(emptyForm)
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')

    if (!form.ruleName.trim()) {
      setError('Please enter a name for this split rule.')
      return
    }

    if (!form.destination) {
      setError('Please select a destination.')
      return
    }

    const [destinationType, destinationId] =
      form.destination.split(':')

    const amount = Number(form.amount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid allocation value greater than zero.')
      return
    }

    if (form.allocationType === 'percentage' && amount > 100) {
      setError('Percentage cannot be greater than 100%.')
      return
    }

    if (
      !Number.isInteger(Number(form.priority)) ||
      Number(form.priority) < 1 ||
      Number(form.priority) > 10
    ) {
      setError('Priority must be between 1 and 10.')
      return
    }

    const duplicate = rules.find((rule) => {
      if (editingRule && String(rule.id) === String(editingRule.id)) {
        return false
      }

      const existingId =
        rule.destination_type === 'wallet'
          ? rule.wallet_id
          : rule.beneficiary_id

      return (
        rule.destination_type === destinationType &&
        String(existingId) === String(destinationId)
      )
    })

    if (duplicate) {
      setError(
        'This destination already has a split rule. Edit its existing rule instead.'
      )
      return
    }

    const payload = {
      rule_name: form.ruleName.trim(),
      status: editingRule ? form.status : 'draft',
      destination_type: destinationType,
      wallet_id: destinationType === 'wallet' ? destinationId : null,
      beneficiary_id:
        destinationType === 'beneficiary' ? destinationId : null,
      allocation_type: form.allocationType,
      amount_minor:
        form.allocationType === 'fixed'
          ? Math.round(amount * 100)
          : null,
      percentage:
        form.allocationType === 'percentage' ? amount : null,
      currency: 'NGN',
      priority: Number(form.priority),
    }

    try {
      setSaving(true)

      if (editingRule) {
        await apiRequest(`/split-rules/${editingRule.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      } else {
        await apiRequest('/split-rules/', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      closeModal()
      await loadData()
    } catch (err) {
      setError(err.message || 'Could not save split rule.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleRule(rule) {
    const currentStatus = getRuleStatus(rule)

    // Draft rules require an in-app confirmation before activation.
    if (currentStatus === 'draft') {
      setActivationTarget(rule)
      return
    }

    const nextStatus = currentStatus === 'active' ? 'paused' : 'active'

    try {
      setError('')

      await apiRequest(`/split-rules/${rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
        }),
      })

      await loadData()
    } catch (err) {
      setError(err.message || 'Could not update rule status.')
    }
  }

  async function confirmActivation() {
    if (!activationTarget || activating) return

    try {
      setActivating(true)
      setError('')

      await apiRequest(`/split-rules/${activationTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'active',
        }),
      })

      setActivationTarget(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Could not activate split rule.')
    } finally {
      setActivating(false)
    }
  }

  function removeRule(rule) {
    setDeleteTarget({
      id: rule.id,
      name: rule.rule_name || getDestinationName(rule),
    })
  }

  async function confirmDeleteRule() {
    if (!deleteTarget) return

    try {
      setError('')

      await apiRequest(`/split-rules/${deleteTarget.id}`, {
        method: 'DELETE',
      })

      setDeleteTarget(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Could not delete split rule.')
      setDeleteTarget(null)
    }
  }

  const activeRules = rules.filter(isRuleActive)

  const pausedRules = rules.filter(
    (rule) => getRuleStatus(rule) === 'paused'
  )

  const draftRules = rules.filter(
    (rule) => getRuleStatus(rule) === 'draft'
  )

  const visibleRules = rules
    .filter((rule) => {
      if (filter === 'active') return getRuleStatus(rule) === 'active'
      if (filter === 'paused') return getRuleStatus(rule) === 'paused'
      if (filter === 'draft') return getRuleStatus(rule) === 'draft'
      return true
    })
    .sort(
      (a, b) =>
        Number(a.priority || 99) - Number(b.priority || 99)
    )

  const fixedTotal = activeRules
    .filter((rule) => rule.allocation_type === 'fixed')
    .reduce(
      (total, rule) => total + Number(rule.amount_minor || 0),
      0
    )

  return (
    <div className="min-h-screen bg-[#F7F7F7] px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">

        {/* Heading */}
        <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#767676]">
              Automate how your salary is distributed
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
              Split Rules
            </h1>
            <p className="mt-1.5 text-xs text-[#767676] sm:text-sm">
              Decide where your salary goes and set the order of allocation.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0088FF] px-5 py-3 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] sm:text-sm"
          >
            <Plus size={18} />
            Create Split Rule
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 px-4 py-3 text-xs font-medium text-[#C9211A] sm:text-sm">
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="rounded-lg p-1 hover:bg-[#FF3830]/10"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Summary */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#767676]">Total rules</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                <SlidersHorizontal size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#000000]">
              {rules.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#767676]">Active rules</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#34C759]/12 text-[#238A3E]">
                <CheckCircle2 size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#000000]">
              {activeRules.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#767676]">Paused rules</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF9638]/15 text-[#B55900]">
                <Pause size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#000000]">
              {pausedRules.length}
            </p>
          </div>
        </div>

        {/* Priority information */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#0088FF]/20 bg-[#0088FF]/6 p-5 sm:flex-row sm:items-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#0088FF] shadow-xs">
            <ArrowUpDown size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              Rule execution priority
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#555555] sm:text-sm">
              Priority 1 is the highest. Rules are processed in ascending
              priority order. Each destination can have only one rule.
            </p>
          </div>
        </div>

        {/* Rules list */}
        <div className="overflow-hidden rounded-2xl border border-[#EFEFEF] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-col justify-between gap-4 border-b border-[#EFEFEF] px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-[#111827] sm:text-lg">
                Your allocation rules
              </h2>
              <p className="mt-1 text-xs text-[#767676] sm:text-sm">
                Manage and arrange your salary destinations.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#EFEFEF] bg-[#F7F7F7] p-1">
              {['all', 'active', 'paused', 'draft'].map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition ${
                    filter === item
                      ? 'bg-[#0088FF] text-white shadow-xs'
                      : 'text-[#767676] hover:text-[#111827]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <LoaderCircle className="animate-spin text-[#0088FF]" size={30} />
            </div>
          ) : visibleRules.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <SlidersHorizontal
                className="mx-auto mb-4 text-[#767676]/60"
                size={40}
              />
              <h3 className="font-semibold text-[#111827]">
                {filter === 'all'
                  ? 'No split rules yet'
                  : `No ${filter} rules`}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#767676]">
                Create a split rule to tell PaySplit how to allocate your salary.
              </p>
              {filter === 'all' && (
                <button
                  onClick={openCreateModal}
                  className="mt-5 rounded-xl bg-[#0088FF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#007CE8]"
                >
                  Create your first rule
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#F5F5F5]">
              {visibleRules.map((rule) => {
                const isWallet = rule.destination_type === 'wallet'
                const destinationName = getDestinationName(rule)
                const status = getRuleStatus(rule)
                const active = status === 'active'

                return (
                  <div
                    key={rule.id}
                    className="flex flex-col gap-5 px-6 py-5 transition hover:bg-[#FBFBFB] lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0088FF]/10 text-[#0088FF]">
                        {isWallet ? <Wallet size={21} /> : <Users size={21} />}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-[#111827]">
                            {rule.rule_name || destinationName}
                          </h3>
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                              active
                                ? 'bg-[#34C759]/12 text-[#238A3E]'
                                : status === 'draft'
                                  ? 'bg-[#0088FF]/10 text-[#0088FF]'
                                  : 'bg-[#FF9638]/15 text-[#B55900]'
                            }`}
                          >
                            {status}
                          </span>
                        </div>

                        <p className="mt-1 text-xs capitalize text-[#767676]">
                          {rule.destination_type} destination: {destinationName}
                        </p>

                        <p className="mt-2 text-sm font-semibold text-[#111827]">
                          {rule.allocation_type === 'percentage'
                            ? `${rule.percentage}% of salary`
                            : `${money(rule.amount_minor)} fixed amount`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                      <div className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-2.5 text-center">
                        <p className="text-[11px] font-medium text-[#767676]">
                          Priority
                        </p>
                        <p className="mt-0.5 text-lg font-bold text-[#0088FF]">
                          {rule.priority}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => toggleRule(rule)}
                          title={
                            status === 'draft'
                              ? 'Activate rule'
                              : active
                                ? 'Pause rule'
                                : 'Resume rule'
                          }
                          className="rounded-lg p-2.5 text-[#555555] transition hover:bg-[#FF9638]/12 hover:text-[#B55900]"
                        >
                          {status === 'draft' ? (
                            <CheckCircle2 size={18} />
                          ) : active ? (
                            <Pause size={18} />
                          ) : (
                            <Play size={18} />
                          )}
                        </button>

                        <button
                          onClick={() => openEditModal(rule)}
                          title="Edit rule"
                          className="rounded-lg p-2.5 text-[#555555] transition hover:bg-[#0088FF]/10 hover:text-[#0088FF]"
                        >
                          <Pencil size={18} />
                        </button>

                        <button
                          onClick={() => removeRule(rule)}
                          title="Delete rule"
                          className="rounded-lg p-2.5 text-[#555555] transition hover:bg-[#FF3830]/10 hover:text-[#C9211A]"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {activeRules.length > 0 && (
          <div className="mt-6 rounded-2xl border border-[#EFEFEF] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <p className="text-xs font-medium text-[#767676]">
              Total of active fixed-amount rules
            </p>
            <p className="mt-1.5 text-xl font-bold text-[#0088FF]">
              {money(fixedTotal)}
            </p>
            <p className="mt-1 text-xs text-[#767676]">
              Percentage rules are calculated separately from the original salary amount.
            </p>
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-xl rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
            <div className="mb-6 flex items-center justify-between border-b border-[#EFEFEF] pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#000000]">
                  {editingRule ? 'Edit Split Rule' : 'Create Split Rule'}
                </h2>
                <p className="mt-1 text-xs text-[#767676] sm:text-sm">
                  Configure where and how much your salary should go.
                </p>
              </div>
              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-[#767676] transition hover:bg-[#F7F7F7] hover:text-[#111827]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                  Rule name
                </label>
                <input
                  required
                  type="text"
                  maxLength={80}
                  value={form.ruleName}
                  onChange={(event) =>
                    setForm({ ...form, ruleName: event.target.value })
                  }
                  placeholder="e.g. Emergency Savings"
                  className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                  Destination
                </label>
                <select
                  required
                  value={form.destination}
                  onChange={(event) =>
                    setForm({ ...form, destination: event.target.value })
                  }
                  className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                >
                  <option value="">Select a destination</option>

                  {wallets.length > 0 && (
                    <optgroup label="Wallets">
                      {wallets.map((wallet) => (
                        <option
                          key={wallet.id}
                          value={`wallet:${wallet.id}`}
                        >
                          {wallet.name}
                        </option>
                      ))}
                    </optgroup>
                  )}

                  {beneficiaries.length > 0 && (
                    <optgroup label="Beneficiaries">
                      {beneficiaries.map((beneficiary) => (
                        <option
                          key={beneficiary.id}
                          value={`beneficiary:${beneficiary.id}`}
                        >
                          {beneficiary.account_holder_name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>

                {wallets.length === 0 && beneficiaries.length === 0 && (
                  <p className="mt-2 text-xs font-medium text-[#B55900]">
                    Add a wallet or beneficiary before creating a rule.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                  Allocation method
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        allocationType: 'fixed',
                        amount: '',
                      })
                    }
                    className={`rounded-xl border p-4 text-left transition ${
                      form.allocationType === 'fixed'
                        ? 'border-[#0088FF] bg-[#0088FF]/8 text-[#0088FF]'
                        : 'border-[#EFEFEF] bg-[#FBFBFB] text-[#555555] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Fixed amount</p>
                    <p className="mt-1 text-xs opacity-80">
                      Set an exact amount in naira.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        allocationType: 'percentage',
                        amount: '',
                      })
                    }
                    className={`rounded-xl border p-4 text-left transition ${
                      form.allocationType === 'percentage'
                        ? 'border-[#0088FF] bg-[#0088FF]/8 text-[#0088FF]'
                        : 'border-[#EFEFEF] bg-[#FBFBFB] text-[#555555] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Percentage</p>
                    <p className="mt-1 text-xs opacity-80">
                      Set a percentage of salary.
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
                  {form.allocationType === 'fixed'
                    ? 'Allocation amount (₦)'
                    : 'Allocation percentage (%)'}
                </label>
                <input
                  required
                  type="number"
                  min="0.01"
                  max={form.allocationType === 'percentage' ? '100' : undefined}
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({ ...form, amount: event.target.value })
                  }
                  placeholder={
                    form.allocationType === 'fixed'
                      ? 'e.g. 25000'
                      : 'e.g. 20'
                  }
                  className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
                />
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wide text-[#414141]">
                    Rule priority
                  </label>
                  <span className="rounded-lg bg-[#0088FF]/10 px-3 py-1 text-xs font-bold text-[#0088FF]">
                    Priority {form.priority}
                  </span>
                </div>

                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={form.priority}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      priority: Number(event.target.value),
                    })
                  }
                  className="w-full cursor-pointer accent-[#0088FF]"
                />

                <div className="mt-2 flex justify-between text-xs text-[#767676]">
                  <span>1 — Highest</span>
                  <span>10 — Lowest</span>
                </div>
              </div>

              <div className="rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] p-4 text-xs text-[#555555] sm:text-sm">
                <p className="font-semibold text-[#111827]">
                  Review your rule
                </p>
                <p className="mt-2">
                  {form.allocationType === 'fixed'
                    ? `A fixed allocation of ${form.amount ? money(Math.round(Number(form.amount) * 100)) : '₦0.00'}`
                    : `${form.amount || '0'}% of your original salary`}
                </p>
                <p className="mt-1">
                  This rule will run at priority {form.priority}.
                </p>
                <p className="mt-1">
                  {editingRule && form.status !== 'draft'
                    ? `Current status: ${form.status}.`
                    : 'This rule will be saved as a Draft and will not run until activated.'}
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-[#EFEFEF] bg-white px-5 py-3 text-xs font-semibold text-[#555555] transition hover:bg-[#F7F7F7] sm:text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    (wallets.length === 0 && beneficiaries.length === 0)
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0088FF] px-5 py-3 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.25)] transition hover:bg-[#007CE8] disabled:opacity-60 sm:text-sm"
                >
                  {saving && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  {editingRule ? 'Save Changes' : 'Save as Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activation confirmation dialog */}
      {activationTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#000000]">
                Activate split rule?
              </h2>
              <button
                type="button"
                onClick={() => setActivationTarget(null)}
                disabled={activating}
                className="rounded-lg p-2 text-[#767676] transition hover:bg-[#F7F7F7] hover:text-[#111827] disabled:opacity-60"
                aria-label="Close confirmation"
              >
                <X size={19} />
              </button>
            </div>

            <p className="text-xs leading-6 text-[#767676] sm:text-sm">
              Are you sure you want to activate{' '}
              <strong className="text-[#111827]">
                {activationTarget.rule_name || getDestinationName(activationTarget)}
              </strong>
              ? This will make it eligible for automatic salary allocation
              when payment conditions are met.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActivationTarget(null)}
                disabled={activating}
                className="rounded-xl border border-[#EFEFEF] bg-white px-5 py-2.5 text-xs font-semibold text-[#555555] transition hover:bg-[#F7F7F7] disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmActivation}
                disabled={activating}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0088FF] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#007CE8] disabled:opacity-60"
              >
                {activating && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                {activating ? 'Activating...' : 'Confirm activation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#000000]">
                Delete split rule?
              </h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg p-2 text-[#767676] transition hover:bg-[#F7F7F7] hover:text-[#111827]"
                aria-label="Close confirmation"
              >
                <X size={19} />
              </button>
            </div>

            <p className="text-xs leading-6 text-[#767676] sm:text-sm">
              Are you sure you want to delete the split rule for{' '}
              <strong className="text-[#111827]">{deleteTarget.name}</strong>? This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#EFEFEF] bg-white px-5 py-2.5 text-xs font-semibold text-[#555555] transition hover:bg-[#F7F7F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteRule}
                className="rounded-xl bg-[#FF3830] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C9211A]"
              >
                Delete Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
