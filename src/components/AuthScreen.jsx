import { useState } from 'react'
import { api, setToken } from '../api.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthScreen({ onLogin }) {
    const [mode, setMode] = useState('login') // 'login' or 'register'
    const [form, setForm] = useState({ name: '', email: '', password: '' })
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)
    const registering = mode === 'register'

    const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

    const switchMode = () => {
        setMode(registering ? 'login' : 'register')
        setError('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (busy) return // blocks double clicks

        const clean = { name: form.name.trim(), email: form.email.trim(), password: form.password }

        // Quick checks here. The server checks everything again.
        if (registering && !clean.name) return setError('Enter your name')
        if (!EMAIL.test(clean.email)) return setError('Enter a valid email address')
        if (!clean.password) return setError('Enter your password')
        if (registering && clean.password.length < 8) return setError('Password must be at least 8 characters')

        setBusy(true)
        setError('')
        try {
            const data = registering ? await api.register(clean) : await api.login(clean)
            if (!data?.token || !data?.user?.id) throw new Error('Unexpected reply from the server. Please try again.')
            setToken(data.token)
            onLogin(data.user)
        } catch (err) {
            setError(err.message)
            setBusy(false)
        }
    }

    return (
        <div className="grid min-h-dvh place-items-center p-4">
            <section className="w-full max-w-sm rounded-2xl border-2 border-ink bg-paper p-6 shadow-[5px_5px_0_var(--color-ink)]">
                <p className="font-display text-4xl font-extrabold leading-tight">SplitEasy</p>
                <h1 className="mt-4 font-display text-2xl font-extrabold">
                    {registering ? 'Create your account' : 'Welcome back'}
                </h1>
                <p className="mt-1">
                    {registering ? 'Your groups and expenses are saved to your account.' : 'Log in to see your groups and expenses.'}
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                    {registering && (
                        <label className="block">
                            <span className="font-semibold">Your name</span>
                            <input className="field mt-1" autoComplete="name" maxLength={40} value={form.name} onChange={setField('name')} />
                        </label>
                    )}

                    <label className="block">
                        <span className="font-semibold">Email</span>
                        <input className="field mt-1" type="email" autoComplete="email" maxLength={120} value={form.email} onChange={setField('email')} />
                    </label>

                    <label className="block">
                        <span className="font-semibold">Password</span>
                        <span className="mt-1 flex items-center gap-3">
                            <input
                                className="field"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete={registering ? 'new-password' : 'current-password'}
                                maxLength={72}
                                value={form.password}
                                onChange={setField('password')}
                            />
                            <button
                                type="button"
                                className="shrink-0 font-semibold underline"
                                aria-pressed={showPassword}
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? 'Hide' : 'Show'}
                            </button>
                        </span>
                        {registering && <span className="text-sm">At least 8 characters.</span>}
                    </label>

                    {error && <p role="alert" className="font-semibold text-chilli">{error}</p>}

                    <button className="btn w-full disabled:cursor-wait disabled:opacity-60" disabled={busy}>
                        {busy ? 'Please wait' : registering ? 'Create account' : 'Log in'}
                    </button>
                </form>

                <p className="mt-5">
                    {registering ? 'Already have an account? ' : 'New here? '}
                    <button type="button" className="font-semibold underline" onClick={switchMode}>
                        {registering ? 'Log in' : 'Create an account'}
                    </button>
                </p>
            </section>
        </div>
    )
}