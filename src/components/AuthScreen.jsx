import { useState } from 'react'
import { api, setToken } from '../api.js'

const input = 'w-full rounded-lg border-2 border-ink bg-paper p-3'

export default function AuthScreen({ onLogin }) {
    const [isNew, setIsNew] = useState(false)
    const [form, setForm] = useState({ name: '', email: '', password: '' })
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)

    const field = (key) => ({
        value: form[key],
        onChange: (e) => setForm({ ...form, [key]: e.target.value }),
        className: input,
        required: true,
    })

    const submit = async (e) => {
        e.preventDefault()
        setError('')
        setBusy(true)
        try {
            const { token, user } = await (isNew ? api.register(form) : api.login(form))
            setToken(token)
            onLogin(user)
        } catch (err) {
            setError(err.message)
            setBusy(false)
        }
    }

    return (
        <div className="flex min-h-dvh items-center justify-center bg-paper p-5">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4">
                <h1 className="font-display text-3xl font-extrabold">SplitEasy</h1>
                {isNew && <input placeholder="Name" autoComplete="name" {...field('name')} />}
                <input type="email" placeholder="Email" autoComplete="email" {...field('email')} />
                <input type="password" placeholder="Password" autoComplete={isNew ? 'new-password' : 'current-password'} {...field('password')} />
                {error && <p role="alert" className="font-semibold text-chilli">{error}</p>}
                <button className="btn w-full" disabled={busy}>
                    {busy ? 'Please wait...' : isNew ? 'Create account' : 'Log in'}
                </button>
                <button type="button" className="underline" onClick={() => { setIsNew(!isNew); setError('') }}>
                    {isNew ? 'Already have an account? Log in' : 'New here? Create an account'}
                </button>
            </form>
        </div>
    )
}