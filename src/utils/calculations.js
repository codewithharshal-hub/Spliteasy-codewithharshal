// All amounts are stored in paise (integers) to avoid decimal errors
export const formatMoney = (paise) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100)

export const CATEGORIES = [
  { id: 'food', label: 'Food', emoji: '🍔' },
  { id: 'travel', label: 'Travel', emoji: '🚗' },
  { id: 'rent', label: 'Rent', emoji: '🏠' },
  { id: 'fun', label: 'Fun', emoji: '🎉' },
  { id: 'shopping', label: 'Shopping', emoji: '🛍️' },
  { id: 'other', label: 'Other', emoji: '📦' },
]

export const categoryOf = (id) =>
  CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1]

// Today as YYYY-MM-DD in the user's own time zone
export const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const formatDate = (date) =>
  date ? new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''

export function equalShares(amount, ids) {
  if (ids.length === 0) return {}
  const base = Math.floor(amount / ids.length)
  const extra = amount % ids.length // leftover paise
  return Object.fromEntries(ids.map((id, i) => [id, base + (i < extra ? 1 : 0)]))
}

// Older expenses have no saved shares, so they are split equally
export const getShares = (e) => e.shares || equalShares(e.amount, e.splitAmong)

export function getSummary(friends, expenses, payments = []) {
  const summary = {}
  friends.forEach((f) => (summary[f.id] = { ...f, paid: 0, share: 0, sent: 0, received: 0 }))

  expenses.forEach((e) => {
    if (summary[e.paidBy]) summary[e.paidBy].paid += e.amount
    Object.entries(getShares(e)).forEach(([id, amount]) => {
      if (summary[id]) summary[id].share += amount
    })
  })

  // Money already handed over between friends
  payments.forEach((p) => {
    if (summary[p.from]) summary[p.from].sent += p.amount
    if (summary[p.to]) summary[p.to].received += p.amount
  })

  // balance > 0: gets money back, balance < 0: owes money
  return Object.values(summary).map((p) => ({
    ...p,
    balance: p.paid - p.share + p.sent - p.received,
  }))
}

// Match people who owe with people who are owed
export function getSettlements(summary) {
  // Biggest amounts first: this gives fewer payments
  const debtors = summary.filter((p) => p.balance < 0).map((p) => ({ id: p.id, name: p.name, amount: -p.balance })).sort((a, b) => b.amount - a.amount)
  const creditors = summary.filter((p) => p.balance > 0).map((p) => ({ id: p.id, name: p.name, amount: p.balance })).sort((a, b) => b.amount - a.amount)
  const result = []
  let i = 0
  let j = 0

  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount)
    result.push({ fromId: debtors[i].id, toId: creditors[j].id, from: debtors[i].name, to: creditors[j].name, amount })
    debtors[i].amount -= amount
    creditors[j].amount -= amount
    if (debtors[i].amount === 0) i++
    if (creditors[j].amount === 0) j++
  }
  return result
}