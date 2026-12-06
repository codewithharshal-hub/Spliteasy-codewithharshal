import { useState } from 'react'

export default function FriendsBox({ friends, expenses, payments = [], onAdd, onRemove }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return setError('Enter a name')
    if (friends.some((f) => f.name.toLowerCase() === clean.toLowerCase()))
      return setError('This name is already added')
    onAdd(clean)
    setName('')
    setError('')
  }

  const handleRemove = (friend) => {
    const inExpense = expenses.some((x) => x.paidBy === friend.id || x.splitAmong.includes(friend.id))
    const inPayment = payments.some((p) => p.from === friend.id || p.to === friend.id)
    if (inExpense || inPayment) return setError(`Delete ${friend.name}'s expenses and payments first`)
    onRemove(friend.id)
    setError('')
  }

  return (
    <section>
      <h2>Who's in?</h2>
      <form onSubmit={handleSubmit} className="mt-2 flex gap-3">
        <input className="field" aria-label="Friend's name" placeholder="Friend's name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">Add</button>
      </form>
      {error && <p role="alert" className="mt-2 font-semibold text-chilli">{error}</p>}
      {friends.length < 2 && <p className="mt-3">Friends still needed to add expenses: {2 - friends.length}</p>}
      <ul className="mt-3">
        {friends.map((f) => (
          <li key={f.id} className="row">
            <span className="text-lg">{f.name}</span>
            <button className="font-semibold text-chilli underline" onClick={() => handleRemove(f)}>Remove</button>
          </li>
        ))}
      </ul>
    </section>
  )
}