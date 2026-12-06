import { useState } from 'react'
import { CATEGORIES, categoryOf, formatDate, formatMoney, getShares } from '../utils/calculations.js'

export default function ExpenseList({ friends, expenses, onEdit, onRemove }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const nameOf = (id) => friends.find((f) => f.id === id)?.name
  const q = query.trim().toLowerCase()

  // Newest date first
  const shown = [...expenses]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .filter(
      (e) =>
        (category === 'all' || categoryOf(e.category).id === category) &&
        (!q || e.title.toLowerCase().includes(q) || (nameOf(e.paidBy) || '').toLowerCase().includes(q))
    )

  const splitText = (e) =>
    e.mode && e.mode !== 'equal'
      ? Object.entries(getShares(e)).map(([id, amount]) => `${nameOf(id)} ${formatMoney(amount)}`).join(', ')
      : e.splitAmong.map(nameOf).join(', ')

  return (
    <section className="mt-7">
      <h2>All expenses</h2>
      {expenses.length === 0 && <p>No expenses yet.</p>}

      {expenses.length > 0 && (
        <div className="mt-2 flex gap-3">
          <input className="field" type="search" aria-label="Search expenses" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className="field" aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
            ))}
          </select>
        </div>
      )}
      {expenses.length > 0 && shown.length === 0 && <p className="mt-3">No expenses match your search.</p>}

      <ul>
        {shown.map((e) => (
          <li key={e.id} className="row">
            <div className="min-w-0 break-words">
              <p className="text-lg font-semibold">{categoryOf(e.category).emoji} {e.title}</p>
              <p className="text-sm opacity-70">
                Paid by {nameOf(e.paidBy)}{e.date && ` on ${formatDate(e.date)}`}. Split: {splitText(e)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-display text-lg font-extrabold">{formatMoney(e.amount)}</p>
              <button className="mr-3 text-sm font-semibold underline" onClick={() => onEdit(e.id)}>Edit</button>
              <button className="text-sm font-semibold text-chilli underline" onClick={() => onRemove(e.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}