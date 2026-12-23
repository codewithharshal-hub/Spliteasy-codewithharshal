import { StrictMode } from 'react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../src/App.jsx'
import { createFakeServer } from './fakeServer.js'

let server

beforeEach(() => {
    server = createFakeServer()
    server.install(vi)
})

// ---------- helpers ----------
const start = () => render(<StrictMode><App /></StrictMode>) // same as main.jsx
const typeInto = (user, label, text) => user.type(screen.getByLabelText(label), text)
const emailBox = () => screen.getByLabelText('Email')
const passwordBox = () => screen.getByLabelText(/^password/i)

async function register(user, { name = 'Asha', email = 'asha@example.com', password = 'Test@1234' } = {}) {
    await user.click(screen.getByRole('button', { name: 'Create an account' }))
    await typeInto(user, 'Your name', name)
    await user.type(emailBox(), email)
    await user.type(passwordBox(), password)
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByRole('button', { name: 'Log out' })
}

async function login(user, { email = 'asha@example.com', password = 'Test@1234' } = {}) {
    await user.type(emailBox(), email)
    await user.type(passwordBox(), password)
    await user.click(screen.getByRole('button', { name: 'Log in' }))
}

async function addFriend(user, name) {
    await user.type(screen.getByLabelText("Friend's name"), name)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await screen.findByText(name, { selector: 'span' })
}

const readyScreen = () => screen.findByLabelText("Friend's name")

// ---------- login and register ----------
describe('Login screen', () => {
    it('shows the login screen when nobody is logged in, and no tabs', () => {
        start()
        expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Expenses' })).not.toBeInTheDocument()
        expect(server.calls).toHaveLength(0)
    })

    it('checks the form before sending anything', async () => {
        const user = userEvent.setup()
        start()
        await user.click(screen.getByRole('button', { name: 'Log in' }))
        expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address')

        await user.type(emailBox(), 'not-an-email')
        await user.click(screen.getByRole('button', { name: 'Log in' }))
        expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address')

        await user.clear(emailBox())
        await user.type(emailBox(), 'a@b.com')
        await user.click(screen.getByRole('button', { name: 'Log in' }))
        expect(screen.getByRole('alert')).toHaveTextContent('Enter your password')
        expect(server.calls).toHaveLength(0)
    })

    it('register: needs a name and a password of 8+ characters', async () => {
        const user = userEvent.setup()
        start()
        await user.click(screen.getByRole('button', { name: 'Create an account' }))
        await user.type(emailBox(), 'a@b.com')
        await user.type(passwordBox(), 'Test@1234')
        await user.click(screen.getByRole('button', { name: 'Create account' }))
        expect(screen.getByRole('alert')).toHaveTextContent('Enter your name')

        await typeInto(user, 'Your name', 'Asha')
        await user.clear(passwordBox())
        await user.type(passwordBox(), 'short')
        await user.click(screen.getByRole('button', { name: 'Create account' }))
        expect(screen.getByRole('alert')).toHaveTextContent('at least 8 characters')
        expect(server.calls).toHaveLength(0)
    })

    it('Show and Hide switch the password field', async () => {
        const user = userEvent.setup()
        start()
        expect(passwordBox()).toHaveAttribute('type', 'password')
        await user.click(screen.getByRole('button', { name: 'Show' }))
        expect(passwordBox()).toHaveAttribute('type', 'text')
        await user.click(screen.getByRole('button', { name: 'Hide' }))
        expect(passwordBox()).toHaveAttribute('type', 'password')
    })

    it('register logs in, saves the token, creates exactly one default group', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()

        expect(localStorage.getItem('spliteasy-token')).toMatch(/^tok\./)
        expect(server.db.groups).toHaveLength(1) // even with StrictMode running effects twice
        expect(screen.getAllByText(/My group/).length).toBeGreaterThan(0)

        const registerCall = server.calls.find((c) => c.path === '/api/auth/register')
        expect(registerCall.auth).toBeUndefined() // no token before login
        const dataCalls = server.calls.filter((c) => c.path.startsWith('/api/groups') || c.path.startsWith('/api/people'))
        expect(dataCalls.length).toBeGreaterThan(0)
        expect(dataCalls.every((c) => /^Bearer tok\./.test(c.auth))).toBe(true)
    })

    it('wrong password and unknown email show the same message and stay on login', async () => {
        const user = userEvent.setup()
        server.db.users.push({ id: 'u1'.padEnd(24, '0'), name: 'Asha', email: 'asha@example.com', password: 'Test@1234' })
        start()
        await login(user, { password: 'WrongPass1' })
        const first = (await screen.findByRole('alert')).textContent
        expect(first).toBe('Invalid email or password')

        await user.clear(emailBox())
        await login(user, { email: 'nobody@example.com' })
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(first))
        expect(localStorage.getItem('spliteasy-token')).toBeNull()
        expect(screen.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument()
    })

    it('a second register with the same email shows the server message', async () => {
        const user = userEvent.setup()
        server.db.users.push({ id: 'u1'.padEnd(24, '0'), name: 'Asha', email: 'asha@example.com', password: 'Test@1234' })
        start()
        await user.click(screen.getByRole('button', { name: 'Create an account' }))
        await typeInto(user, 'Your name', 'Asha')
        await user.type(emailBox(), 'asha@example.com')
        await user.type(passwordBox(), 'Test@1234')
        await user.click(screen.getByRole('button', { name: 'Create account' }))
        expect(await screen.findByRole('alert')).toHaveTextContent('already exists')
    })

    it('a double click on Log in sends only one request', async () => {
        const user = userEvent.setup()
        server.db.users.push({ id: 'u1'.padEnd(24, '0'), name: 'Asha', email: 'asha@example.com', password: 'Test@1234' })
        start()
        await user.type(emailBox(), 'asha@example.com')
        await user.type(passwordBox(), 'Test@1234')
        await user.dblClick(screen.getByRole('button', { name: 'Log in' }))
        await screen.findByRole('button', { name: 'Log out' })
        expect(server.calledWith('POST', '/api/auth/login')).toHaveLength(1)
    })

    it('shows the server problem if the reply has no token', async () => {
        const user = userEvent.setup()
        vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ hello: 'world' }), { status: 200 })))
        start()
        await login(user)
        expect(await screen.findByRole('alert')).toHaveTextContent('Unexpected reply')
        expect(localStorage.getItem('spliteasy-token')).toBeNull()
    })
})

// ---------- staying logged in ----------
describe('Session', () => {
    it('a refresh keeps the user logged in', async () => {
        const user = userEvent.setup()
        const first = start()
        await register(user)
        await readyScreen()
        first.unmount() // like closing the tab

        start()
        await screen.findByRole('button', { name: 'Log out' })
        expect(server.calledWith('GET', '/api/auth/me').length).toBeGreaterThan(0)
    })

    it('a bad saved token sends the user to login and is removed', async () => {
        localStorage.setItem('spliteasy-token', 'garbage')
        start()
        expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
        expect(localStorage.getItem('spliteasy-token')).toBeNull()
    })

    it('server down on load: shows Try again, then recovers', async () => {
        const user = userEvent.setup()
        const first = start()
        await register(user)
        await readyScreen()
        first.unmount()

        server.down = true
        start()
        expect(await screen.findByText('Can\'t load data')).toBeInTheDocument()
        expect(localStorage.getItem('spliteasy-token')).not.toBeNull() // not logged out just because the server is asleep

        server.down = false
        await user.click(screen.getByRole('button', { name: 'Try again' }))
        await screen.findByRole('button', { name: 'Log out' })
    })

    it('log out clears the token and shows the login screen', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await user.click(screen.getByRole('button', { name: 'Log out' }))
        expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
        expect(localStorage.getItem('spliteasy-token')).toBeNull()
    })

    it('if the token stops working mid-session, the user goes back to login', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()

        server.dropAllTokens()
        await user.type(screen.getByLabelText("Friend's name"), 'Ravi')
        await user.click(screen.getByRole('button', { name: 'Add' }))

        expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
        expect(localStorage.getItem('spliteasy-token')).toBeNull()
    })

    it('log out and log in again brings the same data back', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await addFriend(user, 'Ravi')
        await user.click(screen.getByRole('button', { name: 'Log out' }))
        await screen.findByRole('heading', { name: 'Welcome back' })

        await login(user)
        await screen.findByText('Ravi', { selector: 'span' })
    })

    it('one user cannot see another user\'s groups', async () => {
        const user = userEvent.setup()
        start()
        await register(user, { name: 'Asha', email: 'asha@example.com' })
        await readyScreen()
        await addFriend(user, 'Ravi')
        await user.click(screen.getByRole('button', { name: 'Log out' }))
        await screen.findByRole('heading', { name: 'Welcome back' })

        await user.click(screen.getByRole('button', { name: 'Create an account' }))
        await typeInto(user, 'Your name', 'Bunty')
        await user.type(emailBox(), 'bunty@example.com')
        await user.type(passwordBox(), 'Test@1234')
        await user.click(screen.getByRole('button', { name: 'Create account' }))
        await readyScreen()

        expect(screen.queryByText('Ravi')).not.toBeInTheDocument()
        expect(server.db.groups).toHaveLength(2)
        expect(new Set(server.db.groups.map((g) => g.owner)).size).toBe(2)
    })
})


// ---------- groups ----------
describe('Groups', () => {
    async function openRename(user) {
        await readyScreen()
        await user.click(screen.getByRole('button', { name: /Groups$/ }))
        await user.click(screen.getByRole('button', { name: 'Rename' }))
        return screen.getByLabelText('Group name')
    }

    it('rename saves once on Done, not on every key', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        const box = await openRename(user)

        await user.clear(box)
        await user.type(box, 'Goa Trip')
        expect(server.calledWith('PUT', '/api/groups/')).toHaveLength(0) // nothing sent while typing

        await user.click(screen.getByRole('button', { name: 'Done' }))
        await waitFor(() => expect(server.calledWith('PUT', '/api/groups/')).toHaveLength(1))
        expect(server.calledWith('PUT', '/api/groups/')[0].body).toEqual({ name: 'Goa Trip' })
        expect(server.db.groups[0].name).toBe('Goa Trip')
        await waitFor(() => expect(screen.queryByLabelText('Group name')).not.toBeInTheDocument())
    })

    it('the new name is still there after a refresh', async () => {
        const user = userEvent.setup()
        const first = start()
        await register(user)
        const box = await openRename(user)
        await user.clear(box)
        await user.type(box, 'Flat')
        await user.click(screen.getByRole('button', { name: 'Done' }))
        await waitFor(() => expect(server.db.groups[0].name).toBe('Flat'))
        first.unmount()

        start()
        await readyScreen()
        expect(screen.getAllByText('Flat').length).toBeGreaterThan(0)
    })

    it('an empty name is not sent', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        const box = await openRename(user)
        await user.clear(box)
        await user.click(screen.getByRole('button', { name: 'Done' }))
        expect(screen.getByRole('alert')).toHaveTextContent('Enter a group name')
        expect(server.calledWith('PUT', '/api/groups/')).toHaveLength(0)
    })

    it('an unchanged name is not sent', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await openRename(user)
        await user.click(screen.getByRole('button', { name: 'Done' }))
        expect(server.calledWith('PUT', '/api/groups/')).toHaveLength(0)
        expect(screen.queryByLabelText('Group name')).not.toBeInTheDocument()
    })

    it('Cancel closes rename without saving', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        const box = await openRename(user)
        await user.type(box, ' extra')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
        expect(server.calledWith('PUT', '/api/groups/')).toHaveLength(0)
        expect(server.db.groups[0].name).toBe('My group')
    })

    it('a server error while renaming is shown and the old name stays', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        const box = await openRename(user)
        await user.clear(box)
        await user.type(box, 'Trip')
        server.failNext = { method: 'PUT', path: '/api/groups/' }
        await user.click(screen.getByRole('button', { name: 'Done' }))
        expect(await screen.findByText('Something went wrong on the server')).toBeInTheDocument()
        expect(server.db.groups[0].name).toBe('My group')
    })

    it('create a new group, switch to it, then delete it', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await user.click(screen.getByRole('button', { name: /Groups$/ }))
        await user.click(screen.getByRole('button', { name: /New group/ }))
        await user.type(screen.getByLabelText('New group name'), 'Mess')
        await user.click(screen.getByRole('button', { name: 'Create group' }))
        await waitFor(() => expect(server.db.groups).toHaveLength(2))
        await waitFor(() => expect(screen.getAllByText(/Mess/).length).toBeGreaterThan(0))

        vi.spyOn(window, 'confirm').mockReturnValue(true)
        await user.click(screen.getByRole('button', { name: /Groups$/ }))
        await user.click(screen.getByRole('button', { name: 'Delete group' }))
        await waitFor(() => expect(server.db.groups).toHaveLength(1))
        expect(server.db.groups[0].name).toBe('My group')
    })

    it('declining the delete confirmation deletes nothing', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await user.click(screen.getByRole('button', { name: /Groups$/ }))
        await user.click(screen.getByRole('button', { name: /New group/ }))
        await user.type(screen.getByLabelText('New group name'), 'Rent')
        await user.click(screen.getByRole('button', { name: 'Create group' }))
        await waitFor(() => expect(server.db.groups).toHaveLength(2))

        vi.spyOn(window, 'confirm').mockReturnValue(false)
        await user.click(screen.getByRole('button', { name: /Groups$/ }))
        await user.click(screen.getByRole('button', { name: 'Delete group' }))
        expect(server.calledWith('DELETE', '/api/groups/')).toHaveLength(0)
        expect(server.db.groups).toHaveLength(2)
    })
})

// ---------- friends, expenses, payments ----------
describe('Friends, expenses and payments', () => {
    it('adds a friend and blocks a duplicate name', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await addFriend(user, 'Ravi')

        await user.type(screen.getByLabelText("Friend's name"), 'ravi')
        await user.click(screen.getByRole('button', { name: 'Add' }))
        expect(await screen.findByRole('alert')).toHaveTextContent('already added')
        expect(server.db.people).toHaveLength(1)
    })

    it('removes a friend', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await addFriend(user, 'Ravi')
        await user.click(screen.getByRole('button', { name: 'Remove' }))
        await waitFor(() => expect(server.db.people).toHaveLength(0))
    })

    it('full flow: 2 friends, an expense, Mark paid, Undo', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await addFriend(user, 'Ravi')
        await addFriend(user, 'Sita')

        await user.click(screen.getByRole('button', { name: 'Add an expense' }))
        await user.type(screen.getByLabelText('Description'), 'Tea')
        await user.type(screen.getByLabelText('Amount'), '300')
        await user.selectOptions(screen.getByLabelText('Paid by'), 'Ravi')
        await user.click(screen.getByRole('button', { name: 'Add expense' }))

        await waitFor(() => expect(server.db.expenses).toHaveLength(1))
        const saved = server.db.expenses[0]
        expect(saved.amount).toBe(30000) // paise
        expect(await screen.findByText(/Paid by Ravi/)).toBeInTheDocument() // the expense list row

        await user.click(screen.getByRole('button', { name: 'Settle up' }))
        expect(await screen.findByText(/1 payment settle everything/)).toBeInTheDocument()
        await user.dblClick(await screen.findByRole('button', { name: 'Mark Sita paid Ravi' })) // double click must save once
        expect(server.db.groups[0].payments[0].amount).toBe(15000)
        expect(server.calledWith('POST', '/api/groups/')).toHaveLength(1)
        expect(await screen.findByText('All settled up.')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Undo' }))
        await waitFor(() => expect(server.db.groups[0].payments).toHaveLength(0))
        expect(await screen.findByRole('button', { name: 'Mark Sita paid Ravi' })).toBeInTheDocument()
    })

    it('the expense form rejects missing fields without calling the server', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await addFriend(user, 'Ravi')
        await addFriend(user, 'Sita')
        await user.click(screen.getByRole('button', { name: 'Add an expense' }))
        await user.click(screen.getByRole('button', { name: 'Add expense' }))
        expect(screen.getByRole('alert')).toHaveTextContent('Enter what it was for')
        expect(server.calledWith('POST', '/api/expenses')).toHaveLength(0)
    })

    it('Clear data removes friends and expenses of the group only', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await addFriend(user, 'Ravi')
        vi.spyOn(window, 'confirm').mockReturnValue(true)
        await user.click(screen.getByRole('button', { name: /Groups$/ }))
        await user.click(screen.getByRole('button', { name: 'Clear data' }))
        await waitFor(() => expect(server.db.people).toHaveLength(0))
        expect(server.db.groups).toHaveLength(1)
    })
})

describe('Settle up screen', () => {
    it('says there is nothing to settle before any expense', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await user.click(screen.getByRole('button', { name: 'Settle up' }))
        expect(await screen.findByText(/No expenses yet/)).toBeInTheDocument()
    })

    it('the Summary tab no longer has Mark paid buttons', async () => {
        const user = userEvent.setup()
        start()
        await register(user)
        await readyScreen()
        await user.click(screen.getByRole('button', { name: 'Summary' }))
        expect(await screen.findByRole('heading', { name: 'Balances' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Mark/ })).not.toBeInTheDocument()
    })
})

describe('Live site settings', () => {
    it('explains the problem when VITE_API_URL is not set in production', async () => {
        const user = userEvent.setup()
        vi.stubEnv('PROD', true)
        start()
        await login(user)
        expect(await screen.findByRole('alert')).toHaveTextContent('not connected to a server')
        expect(server.calls).toHaveLength(0) // it did not even try localhost
        vi.unstubAllEnvs()
    })
})