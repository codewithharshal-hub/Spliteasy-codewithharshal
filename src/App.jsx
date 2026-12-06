import { useEffect, useRef, useState } from 'react'
import useLocalStorage from './utils/useLocalStorage.js'
import initialData from './utils/initialData.js'
import { makeId } from './utils/id.js'
import { getSummary } from './utils/calculations.js'
import { iconOf } from './utils/groupTypes.js'
import Groups from './components/Groups.jsx'
import FriendsBox from './components/FriendsBox.jsx'
import ExpenseForm from './components/ExpenseForm.jsx'
import ExpenseList from './components/ExpenseList.jsx'
import Summary from './components/Summary.jsx'
import { Intro, Parchi } from './components/SidePanels.jsx'

const TABS = ['Friends', 'Expenses', 'Summary']
const prefersDark = () => !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches

export default function App() {
  const [data, setData] = useLocalStorage('spliteasy-data', initialData)
  const [dark, setDark] = useLocalStorage('spliteasy-dark', prefersDark)
  const [tab, setTab] = useState('Friends')
  const [editingId, setEditingId] = useState(null)
  const mainRef = useRef(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  const group = data.groups.find((g) => g.id === data.activeId) || data.groups[0]
  const { friends, expenses, payments = [] } = group
  const summary = getSummary(friends, expenses, payments)

  // Change only the group that is open right now
  const change = (fn) =>
    setData((d) => ({ ...d, groups: d.groups.map((g) => (g.id === group.id ? fn(g) : g)) }))

  const renameGroup = (name) => change((g) => ({ ...g, name }))
  const addFriend = (name) => change((g) => ({ ...g, friends: [...g.friends, { id: makeId(), name }] }))
  const removeFriend = (id) => change((g) => ({ ...g, friends: g.friends.filter((f) => f.id !== id) }))
  const addExpense = (expense) => change((g) => ({ ...g, expenses: [{ ...expense, id: makeId() }, ...g.expenses] }))
  const saveExpense = (expense) => {
    change((g) => ({ ...g, expenses: g.expenses.map((e) => (e.id === editingId ? { ...expense, id: e.id } : e)) }))
    setEditingId(null)
  }
  const removeExpense = (id) => {
    change((g) => ({ ...g, expenses: g.expenses.filter((e) => e.id !== id) }))
    if (editingId === id) setEditingId(null)
  }
  const addPayment = (payment) =>
    change((g) => ({ ...g, payments: [...(g.payments || []), { ...payment, id: makeId() }] }))
  const removePayment = (id) =>
    change((g) => ({ ...g, payments: (g.payments || []).filter((p) => p.id !== id) }))
  const clearGroup = () => {
    change((g) => ({ ...g, friends: [], expenses: [], payments: [] }))
    setEditingId(null)
  }

  const newGroup = (name, type) => {
    const created = { id: makeId(), type, name: name || `Group ${data.groups.length + 1}`, friends: [], expenses: [], payments: [] }
    setData((d) => ({ groups: [...d.groups, created], activeId: created.id }))
    setEditingId(null)
  }
  const switchGroup = (id) => {
    setData((d) => ({ ...d, activeId: id }))
    setEditingId(null)
  }
  const deleteGroup = () => {
    setData((d) => {
      const groups = d.groups.filter((g) => g.id !== group.id)
      return { groups, activeId: groups[0].id }
    })
    setEditingId(null)
  }

  const startEdit = (id) => {
    setEditingId(id)
    setTab('Expenses')
    mainRef.current?.scrollTo(0, 0)
  }

  return (
    <div className="flex min-h-dvh items-center justify-center gap-12 sm:p-4">
      <Intro />

      <div className="flex h-dvh w-full shrink-0 flex-col overflow-hidden bg-paper sm:h-[calc(100dvh-2rem)] sm:max-h-[820px] sm:w-[380px] sm:rounded-[44px] sm:border-[10px] sm:border-black sm:shadow-2xl">
        <header className="border-b-4 border-onsign bg-sign px-5 pb-3 pt-3 text-onsign">
          <div className="mx-auto mb-2 hidden h-6 w-24 rounded-full bg-black sm:block" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-3xl font-extrabold leading-tight">SplitEasy</p>
              <p className="truncate font-semibold">{iconOf(group)} {group.name || 'Untitled group'}</p>            </div>
            <button
              onClick={() => setDark(!dark)}
              aria-pressed={dark}
              className="shrink-0 rounded-full border-2 border-onsign px-3 py-1 font-semibold"
            >
              {dark ? 'Light mode' : 'Dark mode'}
            </button>
          </div>
        </header>

        <main ref={mainRef} className="flex-1 overflow-y-auto p-5">
          {tab === 'Friends' && (
            <div className="space-y-7">
              <Groups
                groups={data.groups}
                activeId={group.id}
                onSwitch={switchGroup}
                onRename={renameGroup}
                onNew={newGroup}
                onDelete={deleteGroup}
                onClear={clearGroup}
              />
              <FriendsBox friends={friends} expenses={expenses} payments={payments} onAdd={addFriend} onRemove={removeFriend} />
              {friends.length >= 2 && (
                <button className="btn w-full" onClick={() => setTab('Expenses')}>Add an expense</button>
              )}
            </div>
          )}
          {tab === 'Expenses' && (
            <>
              <ExpenseForm
                key={editingId || 'new'}
                friends={friends}
                editing={expenses.find((e) => e.id === editingId) || null}
                onAdd={addExpense}
                onSave={saveExpense}
                onCancel={() => setEditingId(null)}
                onNeedFriends={() => setTab('Friends')}
              />
              <ExpenseList friends={friends} expenses={expenses} onEdit={startEdit} onRemove={removeExpense} />
            </>
          )}
          {tab === 'Summary' && (
            <Summary
              group={group}
              expenses={expenses}
              summary={summary}
              payments={payments}
              onSettle={addPayment}
              onUndo={removePayment}
            />
          )}
        </main>

        <nav className="grid grid-cols-3 border-t-2 border-ink">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              aria-current={tab === t ? 'page' : undefined}
              className={`py-3 font-display text-lg font-semibold ${tab === t ? 'bg-ink text-paper' : ''}`}
            >
              {t}
            </button>
          ))}
        </nav>
      </div>

      <Parchi groupName={group.name} friends={friends} expenses={expenses} />
    </div>
  )
}