import { useState } from 'react'
import { CATEGORIES, equalShares, formatMoney, today } from '../utils/calculations.js'

const MODES = [
  { id: 'equal', label: 'Equal' },
  { id: 'exact', label: 'Exact ₹' },
  { id: 'percent', label: 'Percent %' },
]

export default function ExpenseForm({ friends, editing, onAdd, onSave, onCancel, onNeedFriends }) {
  const [title, setTitle] = useState(editing?.title ?? '')
  const [amount, setAmount] = useState(editing ? String(editing.amount / 100) : '')
  const [paidBy, setPaidBy] = useState(editing?.paidBy ?? '')
  const [category, setCategory] = useState(editing?.category ?? 'food')
  const [date, setDate] = useState(editing?.date ?? today())
  const [mode, setMode] = useState(editing?.mode ?? 'equal')
  const [included, setIncluded] = useState(editing?.splitAmong ?? friends.map((f) => f.id))
  const [values, setValues] = useState(editing?.values ?? {})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const toggle = (id) =>
    setIncluded(included.includes(id) ? included.filter((x) => x !== id) : [...included, id])

  const people = friends.filter((f) => included.includes(f.id))
  const ids = people.map((f) => f.id)
  const total = Number(amount) || 0
  const entered = ids.reduce((sum, id) => sum + (Number(values[id]) || 0), 0)
  const left = (mode === 'exact' ? total : 100) - entered

  const reset = () => {
    setTitle('')
    setAmount('')
    setMode('equal')
    setValues({})
    setIncluded(friends.map((f) => f.id))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const paise = Math.round(total * 100)

    if (!title.trim()) return setError('Enter what it was for')
    if (!(paise > 0)) return setError('Enter an amount above 0')
    if (!friends.some((f) => f.id === paidBy)) return setError('Select who paid')
    if (ids.length === 0) return setError('Select at least one person')

    let shares
    if (mode === 'equal') {
      shares = equalShares(paise, ids)
    } else {
      const nums = ids.map((id) => Number(values[id]) || 0)
      if (nums.some((n) => n < 0)) return setError('Values cannot be negative')
      let cents
      if (mode === 'exact') {
        cents = nums.map((n) => Math.round(n * 100))
        const sum = cents.reduce((a, b) => a + b, 0)
        if (sum !== paise)
          return setError(`Amounts add up to ${formatMoney(sum)} but the total is ${formatMoney(paise)}`)
      } else {
        if (Math.abs(nums.reduce((a, b) => a + b, 0) - 100) > 0.01)
          return setError('Percentages must add up to 100')
        cents = nums.map((n) => Math.round((paise * n) / 100))
        // put any leftover paise on the biggest share
        const diff = paise - cents.reduce((a, b) => a + b, 0)
        cents[cents.indexOf(Math.max(...cents))] += diff
      }
      shares = Object.fromEntries(ids.map((id, i) => [id, cents[i]]))
    }

    const expense = {
      title: title.trim(),
      amount: paise,
      paidBy,
      splitAmong: ids,
      shares,
      mode,
      values: mode === 'equal' ? {} : Object.fromEntries(ids.map((id) => [id, values[id] ?? ''])),
      category,
      date: date || today(),
    }

    setBusy(true)
    try {
      if (editing) {
        await onSave(expense)
      } else {
        await onAdd(expense)
        reset()
      }
    } catch (err) {
      setError(err.message) // the server's reason, shown under the form
    } finally {
      setBusy(false)
    }
  }

  if (friends.length < 2)
    return (
      <section>
        <h2>Add friends first</h2>
        <p className="mb-3">You need at least 2 people to split an expense.</p>
        <button className="btn" onClick={onNeedFriends}>Add friends</button>
      </section>
    )

  return (
    <section>
      <h2>{editing ? 'Edit expense' : 'New expense'}</h2>
      <form onSubmit={handleSubmit} className="mt-2 space-y-3">
        <input className="field" aria-label="Description" placeholder="What for? (tea, petrol)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="field" aria-label="Amount" type="number" min="0" step="0.01" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <div className="flex gap-3">
          <select className="field" aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
            ))}
          </select>
          <input className="field" aria-label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <select className="field" aria-label="Paid by" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          <option value="">Who paid?</option>
          {friends.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>

        <fieldset>
          <legend className="font-semibold">Split between</legend>
          <div role="group" aria-label="Split type" className="mt-1 flex overflow-hidden rounded-lg border-2 border-ink">
            {MODES.map((m) => (
              <button
                type="button"
                key={m.id}
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`flex-1 py-1.5 text-sm font-semibold ${mode === m.id ? 'bg-ink text-paper' : ''}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {friends.map((f) => (
              <label key={f.id} className="flex items-center gap-2 rounded-full border-2 border-ink px-3 py-1 has-checked:bg-sign has-checked:text-onsign">
                <input type="checkbox" className="accent-ink" checked={included.includes(f.id)} onChange={() => toggle(f.id)} />
                {f.name}
              </label>
            ))}
          </div>

          {mode !== 'equal' && people.length > 0 && (
            <div className="mt-3 space-y-2">
              {people.map((f) => (
                <label key={f.id} className="flex items-center justify-between gap-3">
                  <span className="truncate">{f.name}</span>
                  <span className="w-28 shrink-0">
                    <input
                      className="field"
                      type="number"
                      min="0"
                      step="0.01"
                      aria-label={`${f.name}'s ${mode === 'exact' ? 'amount' : 'percent'}`}
                      placeholder={mode === 'exact' ? '₹' : '%'}
                      value={values[f.id] ?? ''}
                      onChange={(e) => setValues({ ...values, [f.id]: e.target.value })}
                    />
                  </span>
                </label>
              ))}
              <p className="text-sm font-semibold">
                Left to assign: {mode === 'exact' ? `₹${left.toFixed(2)}` : `${left.toFixed(2)}%`}
              </p>
            </div>
          )}
        </fieldset>

        {error && <p role="alert" className="font-semibold text-chilli">{error}</p>}
        <div className="flex gap-3">
          <button className="btn flex-1 disabled:cursor-wait disabled:opacity-60" disabled={busy}>
            {busy ? 'Saving' : editing ? 'Save changes' : 'Add expense'}
          </button>          {editing && (
            <button type="button" className="rounded-lg border-2 border-ink px-4 py-2 font-semibold" onClick={onCancel}>Cancel</button>
          )}
        </div>
      </form>
    </section>
  )
}