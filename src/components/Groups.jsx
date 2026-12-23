import { useState } from 'react'
import { GROUP_TYPES, iconOf } from '../utils/groupTypes.js'
import { formatMoney } from '../utils/calculations.js'

const typeLabel = (group) => GROUP_TYPES.find((t) => t.id === group.type)?.label ?? 'Group'

export default function Groups({ groups, activeId, stats, onSwitch, onRename, onNew, onDelete, onClear }) {
  const active = groups.find((g) => g.id === activeId) || groups[0]
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [type, setType] = useState('trip')
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [renameError, setRenameError] = useState('')
  const [saving, setSaving] = useState(false)
  const chosen = GROUP_TYPES.find((t) => t.id === type)

  const pickType = (id) => {
    setType(id)
    setError('')
  }

  const closeCreate = () => {
    setCreating(false)
    setNewName('')
    setError('')
  }

  const handleNew = (e) => {
    e.preventDefault()
    const name = newName.trim()
    if (type === 'custom' && !name) return setError('Type what this group is for')
    onNew(name || chosen.label, type)
    closeCreate()
    setOpen(false)
  }

  const startRename = () => {
    setDraft(active.name || '')
    setRenameError('')
    setRenaming(true)
  }

  const stopRename = () => {
    setRenaming(false)
    setRenameError('')
  }

  // Saves once, when Done is pressed (not on every keystroke)
  const handleRename = async (e) => {
    e.preventDefault()
    if (saving) return
    const name = draft.trim()
    if (!name) return setRenameError('Enter a group name')
    if (name === active.name) return stopRename()
    setSaving(true)
    await onRename(name)
    setSaving(false)
    stopRename()
  }

  const handleSwitch = (id) => {
    stopRename()
    setOpen(false)
    onSwitch(id)
  }

  const handleClear = () => {
    if (window.confirm(`Clear all friends and expenses in "${active.name || 'this group'}"?`)) onClear()
  }

  const handleDelete = () => {
    if (window.confirm(`Delete the group "${active.name || 'Untitled group'}"?`)) onDelete()
  }

  return (
    <section aria-label="Groups">
      {/* One line about the open group. Tap it to see all groups */}
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-xl border-2 border-ink px-3 py-3 text-left shadow-[3px_3px_0_var(--color-ink)]"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-sign text-2xl text-onsign">
          {iconOf(active)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-xl font-extrabold leading-tight">
            {active.name || 'Untitled group'}
          </span>
          <span className="block text-sm leading-tight">
            {stats
              ? `${stats.friends} ${stats.friends === 1 ? 'friend' : 'friends'} · ${formatMoney(stats.total)} spent`
              : typeLabel(active)}
          </span>
        </span>
        <span className="shrink-0 font-semibold underline">{open ? 'Close' : 'Groups'}</span>
      </button>

      {open && (
        <div className="mt-4">
          {/* Like a chat list: one row per group, the open one is highlighted */}
          <ul className="overflow-hidden rounded-xl border-2 border-ink">
            {groups.map((g) => {
              const isActive = g.id === active.id
              return (
                <li key={g.id} className="border-b-2 border-dashed border-ink/30">
                  <button
                    onClick={() => handleSwitch(g.id)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex w-full items-center gap-3 px-3 py-3 text-left ${isActive ? 'bg-sign text-onsign' : ''}`}
                  >
                    <span
                      className={`grid size-12 shrink-0 place-items-center rounded-full border-2 text-2xl ${isActive ? 'border-onsign bg-paper' : 'border-ink bg-ink/10'
                        }`}
                    >
                      {iconOf(g)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-xl font-extrabold leading-tight">
                        {g.name || 'Untitled group'}
                      </span>
                      <span className="block truncate text-sm">{typeLabel(g)}</span>
                    </span>
                    <span aria-hidden className="font-display text-2xl">{isActive ? '✓' : '›'}</span>
                  </button>
                </li>
              )
            })}
            <li>
              <button
                onClick={() => setCreating(true)}
                aria-expanded={creating}
                className="flex w-full items-center gap-3 px-3 py-3 text-left font-semibold"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-dashed border-ink/60 font-display text-2xl">+</span>
                New group
              </button>
            </li>
          </ul>

          {/* Actions for the open group */}
          {renaming ? (
            <form className="mt-3" onSubmit={handleRename}>
              <div className="flex gap-2">
                <input
                  autoFocus
                  className="field"
                  aria-label="Group name"
                  maxLength={30}
                  placeholder="e.g. Goa Trip"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button className="btn shrink-0 disabled:opacity-60" disabled={saving}>{saving ? 'Saving' : 'Done'}</button>
              </div>
              {renameError && <p role="alert" className="mt-2 font-semibold text-chilli">{renameError}</p>}
              <button type="button" className="mt-2 font-semibold underline" onClick={stopRename}>Cancel</button>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              <button className="font-semibold underline" onClick={startRename}>Rename</button>
              <button className="font-semibold text-chilli underline" onClick={handleClear}>Clear data</button>
              {groups.length > 1 && (
                <button className="font-semibold text-chilli underline" onClick={handleDelete}>Delete group</button>
              )}
            </div>
          )}

          {creating && (
            <form onSubmit={handleNew} className="mt-5 space-y-3 rounded-xl border-2 border-dashed border-ink/60 p-4">
              <h3 className="font-display text-xl font-extrabold">What is it for?</h3>
              <div role="group" aria-label="Group type" className="grid grid-cols-2 gap-2">
                {GROUP_TYPES.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    aria-pressed={type === t.id}
                    onClick={() => pickType(t.id)}
                    className={`flex items-center gap-2 rounded-lg border-2 border-ink px-3 py-2 text-left font-semibold ${type === t.id ? 'bg-sign text-onsign shadow-[2px_2px_0_var(--color-ink)]' : ''
                      }`}
                  >
                    <span className="text-xl">{t.emoji}</span>
                    {t.label}
                  </button>
                ))}
              </div>
              <input
                autoFocus
                className="field"
                aria-label="New group name"
                maxLength={30}
                placeholder={chosen.hint}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              {error && <p role="alert" className="font-semibold text-chilli">{error}</p>}
              <div className="flex gap-3">
                <button className="btn flex-1">Create group</button>
                <button type="button" className="font-semibold underline" onClick={closeCreate}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  )
}