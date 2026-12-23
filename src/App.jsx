import { useEffect, useRef, useState } from 'react'
import useLocalStorage from './utils/useLocalStorage.js'
import { api, getToken, clearToken } from './api.js'
import { getSummary } from './utils/calculations.js'
import { iconOf } from './utils/groupTypes.js'
import AuthScreen from './components/AuthScreen.jsx'
import Groups from './components/Groups.jsx'
import FriendsBox from './components/FriendsBox.jsx'
import ExpenseForm from './components/ExpenseForm.jsx'
import ExpenseList from './components/ExpenseList.jsx'
import SettleUp from './components/SettleUp.jsx'
import Summary from './components/Summary.jsx'
import ServerStatus from './components/ServerStatus.jsx'
import { Intro, Parchi } from './components/SidePanels.jsx'

const TABS = ['Friends', 'Expenses', 'Settle up', 'Summary']
const prefersDark = () => !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches
const createDefaultGroup = () => api.createGroup('My group', 'trip')
export default function App() {
  const [dark, setDark] = useLocalStorage('spliteasy-dark', prefersDark)
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(!!getToken())
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  // A rejected token sends the user back to the login screen
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener('spliteasy-logout', onLogout)
    return () => window.removeEventListener('spliteasy-logout', onLogout)
  }, [])

  // Restore a saved login
  useEffect(() => {
    if (!getToken()) return
    setChecking(true)
    setError('')
    api.me()
      .then((me) => { setUser(me); setChecking(false) })
      .catch((err) => {
        if (err.status === 401) setChecking(false)
        else setError(err.message)
      })
  }, [attempt])

  const logout = () => {
    clearToken()
    setUser(null)
  }

  if (checking) {
    return <ServerStatus status={error ? 'error' : 'loading'} error={error} onRetry={() => setAttempt((n) => n + 1)} />
  }
  if (!user) return <AuthScreen onLogin={setUser} />
  return <Home key={user.id} user={user} onLogout={logout} dark={dark} setDark={setDark} />
}

function Home({ user, onLogout, dark, setDark }) {
  const [groups, setGroups] = useState([])
  const [activeId, setActiveId] = useLocalStorage(`spliteasy-active-${user.id}`, '')
  const [friends, setFriends] = useState([])
  const [expenses, setExpenses] = useState([])
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState('Friends')
  const [editingId, setEditingId] = useState(null)
  const mainRef = useRef(null)
  const firstGroup = useRef(null) // stops two default groups being created

  const group = groups.find((g) => g.id === activeId) || groups[0]
  const payments = group?.payments || []
  const summary = getSummary(friends, expenses, payments)

  // Load my groups, and make one for a new account
  useEffect(() => {
    let stale = false
    setStatus('loading')
    setStatus('loading')
    setLoadError('')   // <- yeh line add kar
    api.listGroups()
      .then(async (list) => {
        if (list.length) return list
        firstGroup.current ||= createDefaultGroup().finally(() => { firstGroup.current = null })
        return [await firstGroup.current]
      })
      .then((list) => { if (!stale) setGroups(list) })
      .catch((err) => {
        if (stale) return
        setLoadError(err.message)
        setStatus('error')
      })
    return () => { stale = true }
  }, [reloadKey])

  // Load friends and expenses of the open group
  useEffect(() => {
    if (!group?.id) return
    let stale = false
    setStatus('loading')
    setFriends([])
    setExpenses([])
    Promise.all([api.listPeople(group.id), api.listExpenses(group.id)])
      .then(([people, list]) => {
        if (stale) return
        setFriends(people)
        setExpenses(list)
        setStatus('ready')
      })
      .catch((err) => {
        if (stale) return
        setLoadError(err.message)
        setStatus('error')
      })
    return () => { stale = true }
  }, [group?.id, reloadKey])

  const run = async (action) => {
    setNotice('')
    try {
      await action()
    } catch (err) {
      setNotice(err.message)
    }
  }

  const changePayments = (groupId, fn) =>
    setGroups((list) => list.map((g) => (g.id === groupId ? { ...g, payments: fn(g.payments || []) } : g)))

  const addFriend = async (name) => {
    const person = await api.addPerson(name, group.id)
    setFriends((list) => [...list, person])
  }
  const removeFriend = async (id) => {
    await api.removePerson(id)
    setFriends((list) => list.filter((f) => f.id !== id))
  }
  const addExpense = async (expense) => {
    const saved = await api.addExpense(expense, group.id)
    setExpenses((list) => [saved, ...list])
  }
  const saveExpense = async (expense) => {
    const saved = await api.saveExpense(editingId, expense)
    setExpenses((list) => list.map((e) => (e.id === saved.id ? saved : e)))
    setEditingId(null)
  }
  const removeExpense = (id) =>
    run(async () => {
      await api.removeExpense(id)
      setExpenses((list) => list.filter((e) => e.id !== id))
      if (editingId === id) setEditingId(null)
    })

  const addPayment = (payment) =>
    run(async () => {
      const saved = await api.addPayment(group.id, payment)
      changePayments(group.id, (list) => [...list, saved])
    })
  const removePayment = (id) =>
    run(async () => {
      await api.removePayment(group.id, id)
      changePayments(group.id, (list) => list.filter((p) => p.id !== id))
    })

  const clearGroup = () =>
    run(async () => {
      try {
        await Promise.all(expenses.map((e) => api.removeExpense(e.id)))
        for (const p of payments) await api.removePayment(group.id, p.id) // one at a time, same document
        await Promise.all(friends.map((f) => api.removePerson(f.id)))
      } finally {
        setEditingId(null)
        setReloadKey((k) => k + 1) // show what is really left
      }
    })

  const newGroup = (name, type) =>
    run(async () => {
      const created = await api.createGroup(name || `Group ${groups.length + 1}`, type)
      setGroups((list) => [...list, created])
      setActiveId(created.id)
      setEditingId(null)
    })
  const renameGroup = (name) =>
    run(async () => {
      const saved = await api.renameGroup(group.id, name)
      setGroups((list) => list.map((g) => (g.id === saved.id ? saved : g)))
    })

  const switchGroup = (id) => {
    setActiveId(id)
    setEditingId(null)
  }
  const deleteGroup = () =>
    run(async () => {
      await api.deleteGroup(group.id)
      const rest = groups.filter((g) => g.id !== group.id)
      const next = rest.length ? rest : [await createDefaultGroup()]
      setGroups(next)
      setActiveId(next[0].id)
      setEditingId(null)
    })

  const startEdit = (id) => {
    setEditingId(id)
    setTab('Expenses')
    mainRef.current?.scrollTo(0, 0)
  }

  const retry = () => setReloadKey((k) => k + 1)
  const ready = status === 'ready'

  if (!group) return <ServerStatus status={status} error={loadError} onRetry={retry} />

  return (
    <div className="flex min-h-dvh items-center justify-center gap-12 sm:p-4">
      <Intro />

      <div className="flex h-dvh w-full shrink-0 flex-col overflow-hidden bg-paper sm:h-[calc(100dvh-2rem)] sm:max-h-[820px] sm:w-[380px] sm:rounded-[44px] sm:border-[10px] sm:border-black sm:shadow-2xl">
        <header className="border-b-4 border-onsign bg-sign px-5 pb-3 pt-3 text-onsign">
          <div className="mx-auto mb-2 hidden h-6 w-24 rounded-full bg-black sm:block" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-3xl font-extrabold leading-tight">SplitEasy</p>
              <p className="truncate font-semibold">{iconOf(group)} {group.name || 'Untitled group'}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <button onClick={() => setDark(!dark)} aria-pressed={dark} className="rounded-full border-2 border-onsign px-3 py-1 font-semibold">
                {dark ? 'Light mode' : 'Dark mode'}
              </button>
              <button onClick={onLogout} className="font-semibold underline">Log out</button>
            </div>
          </div>
        </header>

        <main ref={mainRef} className="flex-1 overflow-y-auto p-5">
          {notice && (
            <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-lg border-2 border-chilli p-3 font-semibold text-chilli">
              <span>{notice}</span>
              <button className="shrink-0 underline" onClick={() => setNotice('')}>Dismiss</button>
            </div>
          )}

          {tab === 'Friends' && (
            <div className="space-y-7">
              <Groups
                groups={groups}
                activeId={group.id}
                stats={ready ? { friends: friends.length, total: expenses.reduce((sum, e) => sum + e.amount, 0) } : null}
                onSwitch={switchGroup}
                onRename={renameGroup}
                onNew={newGroup}
                onDelete={deleteGroup}
                onClear={clearGroup}
              />
              {ready ? (
                <>
                  <FriendsBox friends={friends} expenses={expenses} payments={payments} onAdd={addFriend} onRemove={removeFriend} />
                  {friends.length >= 2 && (
                    <button className="btn w-full" onClick={() => setTab('Expenses')}>Add an expense</button>
                  )}
                </>
              ) : (
                <ServerStatus status={status} error={loadError} onRetry={retry} />
              )}
            </div>
          )}

          {tab !== 'Friends' && !ready && <ServerStatus status={status} error={loadError} onRetry={retry} />}

          {tab === 'Expenses' && ready && (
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

          {tab === 'Settle up' && ready && (
            <SettleUp summary={summary} expenses={expenses} payments={payments} onSettle={addPayment} onUndo={removePayment} />
          )}

          {tab === 'Summary' && ready && (
            <Summary group={{ ...group, friends, expenses }} expenses={expenses} summary={summary} />
          )}
        </main>

        <nav className="grid grid-cols-4 border-t-2 border-ink">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              aria-current={tab === t ? 'page' : undefined}
              className={`py-3 font-display text-base font-semibold ${tab === t ? 'bg-ink text-paper' : ''}`}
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