import { useState } from 'react'
import { GROUP_TYPES, iconOf } from '../utils/groupTypes.js'

export default function Groups({ groups, activeId, onSwitch, onRename, onNew, onDelete, onClear }) {
  const [type, setType] = useState('trip')
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const active = groups.find((g) => g.id === activeId) || groups[0]
  const chosen = GROUP_TYPES.find((t) => t.id === type)

  const pickType = (id) => {
    setType(id)
    setError('')
  }

  const handleNew = (e) => {
    e.preventDefault()
    const name = newName.trim()
    if (type === 'custom' && !name) return setError('Type what this group is for')
    onNew(name || chosen.label, type)
    setNewName('')
    setError('')
  }

  const handleClear = () => {
    if (window.confirm(`Clear all friends and expenses in "${active.name || 'this group'}"?`)) onClear()
  }

  const handleDelete = () => {
    if (window.confirm(`Delete the group "${active.name || 'Untitled group'}"?`)) onDelete()
  }

  return (
    <section>
      <h2>Your groups</h2>
      <div className="mt-2 space-y-3">
        <select className="field" aria-label="Switch group" value={active.id} onChange={(e) => onSwitch(e.target.value)}>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{iconOf(g)} {g.name || 'Untitled group'}</option>
          ))}
        </select>
        <label className="block">
          <span className="font-semibold">Group name</span>
          <input className="field mt-1" maxLength={30} placeholder="e.g. Goa Trip" value={active.name} onChange={(e) => onRename(e.target.value)} />
        </label>
        <div className="flex gap-5">
          <button className="font-semibold text-chilli underline" onClick={handleClear}>Clear data</button>
          {groups.length > 1 && (
            <button className="font-semibold text-chilli underline" onClick={handleDelete}>Delete group</button>
          )}
        </div>
      </div>

      <form onSubmit={handleNew} className="mt-6 space-y-3">
        <h3 className="font-display text-xl font-extrabold">Start a new group</h3>
        <div role="group" aria-label="Group type" className="flex flex-wrap gap-2">
          {GROUP_TYPES.map((t) => (
            <button
              type="button"
              key={t.id}
              aria-pressed={type === t.id}
              onClick={() => pickType(t.id)}
              className={`rounded-full border-2 border-ink px-3 py-1 text-sm font-semibold ${type === t.id ? 'bg-sign text-onsign' : ''}`}
            >
              {t.emoji} {t.label}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <input className="field" aria-label="New group name" maxLength={30} placeholder={chosen.hint} value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button className="btn shrink-0 whitespace-nowrap">Create</button>
        </div>
        {error && <p role="alert" className="font-semibold text-chilli">{error}</p>}
      </form>
    </section>
  )
}