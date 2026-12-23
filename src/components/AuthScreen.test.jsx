import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, test, expect, beforeEach } from 'vitest'
import AuthScreen from './AuthScreen.jsx'
import { api, setToken } from '../api.js'

vi.mock('../api.js', () => ({
    api: { login: vi.fn(), register: vi.fn() },
    setToken: vi.fn(),
}))

beforeEach(() => vi.clearAllMocks())

const fillLogin = async (user) => {
    await user.type(screen.getByLabelText('Email'), 'a@b.com')
    await user.type(screen.getByLabelText(/^password/i), 'secret123')
}

test('successful login saves the token and calls onLogin', async () => {
    const user = userEvent.setup()
    api.login.mockResolvedValue({ token: 't123', user: { id: '1', name: 'Harshal' } })
    const onLogin = vi.fn()
    render(<AuthScreen onLogin={onLogin} />)

    await fillLogin(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() => expect(onLogin).toHaveBeenCalledWith({ id: '1', name: 'Harshal' }))
    expect(setToken).toHaveBeenCalledWith('t123')
    expect(api.login).toHaveBeenCalledWith({ name: '', email: 'a@b.com', password: 'secret123' })
})

test('wrong password shows the server message', async () => {
    const user = userEvent.setup()
    api.login.mockRejectedValue(new Error('Invalid email or password'))
    const onLogin = vi.fn()
    render(<AuthScreen onLogin={onLogin} />)

    await fillLogin(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(setToken).not.toHaveBeenCalled()
    expect(onLogin).not.toHaveBeenCalled()
})

test('switching to register shows the name field', async () => {
    const user = userEvent.setup()
    render(<AuthScreen onLogin={vi.fn()} />)
    expect(screen.queryByLabelText('Your name')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByLabelText('Your name')).toBeInTheDocument()
})

test('a bad form never calls the api', async () => {
    const user = userEvent.setup()
    render(<AuthScreen onLogin={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address')
    expect(api.login).not.toHaveBeenCalled()
})

test('a reply without a token is rejected', async () => {
    const user = userEvent.setup()
    api.login.mockResolvedValue({ hello: 'world' })
    const onLogin = vi.fn()
    render(<AuthScreen onLogin={onLogin} />)
    await fillLogin(user)
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Unexpected reply')
    expect(setToken).not.toHaveBeenCalled()
    expect(onLogin).not.toHaveBeenCalled()
})