const SET_URL = import.meta.env.VITE_API_URL || ''
// A slash at the end is removed, so ".../" and "..." both work
const BASE = (SET_URL || 'http://localhost:5000').replace(/\/+$/, '')
const KEY = 'spliteasy-token'

export const getToken = () => localStorage.getItem(KEY)
export const setToken = (token) => localStorage.setItem(KEY, token)
export const clearToken = () => localStorage.removeItem(KEY)

async function request(path, options = {}) {
    const token = getToken()
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    // On the live site there is no localhost backend, so say what is really wrong
    if (import.meta.env.PROD && !SET_URL) {
        throw new Error('This site is not connected to a server yet. Set VITE_API_URL in Vercel and redeploy.')
    }

    let res
    try {
        res = await fetch(`${BASE}${path}`, { ...options, headers })
    } catch {
        throw new Error('Cannot reach the server. Check your internet and that the backend is running.')
    }

    const data = await res.json().catch(() => null)
    if (!res.ok) {
        // A saved token was rejected: log out. A wrong password on login does not count
        if (res.status === 401 && token && !['/api/auth/login', '/api/auth/register'].includes(path)) {
            clearToken()
            window.dispatchEvent(new Event('spliteasy-logout'))
        }
        const error = new Error(data?.message || `Request failed (${res.status})`)
        error.status = res.status
        throw error
    }
    return data
}

const send = (method, body) => ({ method, body: JSON.stringify(body) })
const group = (groupId) => `?groupId=${encodeURIComponent(groupId)}`

export const api = {
    register: (form) => request('/api/auth/register', send('POST', form)),
    login: (form) => request('/api/auth/login', send('POST', form)),
    me: () => request('/api/auth/me'),

    listPeople: (groupId) => request(`/api/people${group(groupId)}`),
    addPerson: (name, groupId) => request('/api/people', send('POST', { name, groupId })),
    removePerson: (id) => request(`/api/people/${id}`, { method: 'DELETE' }),

    listExpenses: (groupId) => request(`/api/expenses${group(groupId)}`),
    addExpense: (expense, groupId) => request('/api/expenses', send('POST', { ...expense, groupId })),
    saveExpense: (id, expense) => request(`/api/expenses/${id}`, send('PUT', expense)),
    removeExpense: (id) => request(`/api/expenses/${id}`, { method: 'DELETE' }),

    listGroups: () => request('/api/groups'),
    createGroup: (name, type) => request('/api/groups', send('POST', { name, type })),
    deleteGroup: (id) => request(`/api/groups/${id}`, { method: 'DELETE' }),
    addPayment: (groupId, payment) => request(`/api/groups/${groupId}/payments`, send('POST', payment)),
    removePayment: (groupId, id) => request(`/api/groups/${groupId}/payments/${id}`, { method: 'DELETE' }),
    renameGroup: (id, name) => request(`/api/groups/${id}`, send('PUT', { name })),
}