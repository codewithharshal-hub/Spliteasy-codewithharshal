// A small pretend backend that lives in memory.
// It follows the same rules as the real one: login, ownership, 404 for other people's groups.
let counter = 0
const newId = () => (++counter).toString(16).padStart(24, '0')

export function createFakeServer() {
    const db = { users: [], groups: [], people: [], expenses: [] }
    const server = {
        db,
        calls: [], // every request: { method, path, body, auth }
        down: false, // true = the network is unreachable
        failNext: null, // { method, path } => reply 500 once
        calledWith: (method, pathStart) => server.calls.filter((c) => c.method === method && c.path.startsWith(pathStart)),
        dropAllTokens: () => { db.users.forEach((u) => { u.tokenVersion = (u.tokenVersion || 0) + 1 }) },
    }

    const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
    const tokenOf = (u) => `tok.${u.id}.${u.tokenVersion || 0}`
    const userFrom = (auth) => {
        const m = /^Bearer tok\.(\w+)\.(\d+)$/.exec(auth || '')
        if (!m) return null
        return db.users.find((u) => u.id === m[1] && (u.tokenVersion || 0) === Number(m[2])) || null
    }
    const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email })
    const myGroup = (user, id) => db.groups.find((g) => g.id === id && g.owner === user.id)

    async function handle(url, options = {}) {
        if (server.down) throw new TypeError('Failed to fetch')
        const u = new URL(url)
        const method = options.method || 'GET'
        const path = u.pathname + u.search
        const body = options.body ? JSON.parse(options.body) : undefined
        const auth = options.headers?.Authorization
        server.calls.push({ method, path, body, auth })

        if (server.failNext && server.failNext.method === method && path.startsWith(server.failNext.path)) {
            server.failNext = null
            return json(500, { message: 'Something went wrong on the server' })
        }

        // --- auth (no login needed)
        if (path === '/api/auth/register' && method === 'POST') {
            const { name, email, password } = body || {}
            if (!name || !email || !password || password.length < 8) return json(400, { message: 'Check your name, email and password' })
            if (db.users.some((x) => x.email === email.toLowerCase())) return json(409, { message: 'An account with this email already exists' })
            const user = { id: newId(), name, email: email.toLowerCase(), password }
            db.users.push(user)
            return json(201, { token: tokenOf(user), user: publicUser(user) })
        }
        if (path === '/api/auth/login' && method === 'POST') {
            const user = db.users.find((x) => x.email === (body?.email || '').toLowerCase())
            if (!user || user.password !== body.password) return json(401, { message: 'Invalid email or password' })
            return json(200, { token: tokenOf(user), user: publicUser(user) })
        }

        // --- everything below needs a valid token
        const user = userFrom(auth)
        if (!user) return json(401, { message: 'Please log in first' })

        if (path === '/api/auth/me') return json(200, publicUser(user))

        if (path === '/api/groups' && method === 'GET') return json(200, db.groups.filter((g) => g.owner === user.id).map(({ owner, ...g }) => g))
        if (path === '/api/groups' && method === 'POST') {
            if (!body?.name || body.name.length > 30) return json(400, { message: 'Group name must be 1 to 30 characters' })
            const g = { id: newId(), owner: user.id, name: body.name, type: body.type || 'custom', payments: [] }
            db.groups.push(g)
            const { owner, ...rest } = g
            return json(201, rest)
        }

        let m = /^\/api\/groups\/(\w+)(?:\/payments(?:\/(\w+))?)?$/.exec(path)
        if (m) {
            const g = myGroup(user, m[1])
            if (!g) return json(404, { message: 'Group not found' })
            const { owner, ...rest } = g
            if (path.includes('/payments')) {
                if (method === 'POST') {
                    const p = { id: newId(), from: body.from, to: body.to, amount: body.amount }
                    g.payments.push(p)
                    return json(201, p)
                }
                if (method === 'DELETE') {
                    g.payments = g.payments.filter((p) => p.id !== m[2])
                    return json(200, { ok: true })
                }
            }
            if (method === 'PUT') {
                if (!body?.name || !body.name.trim() || body.name.length > 30) return json(400, { message: 'Group name must be 1 to 30 characters' })
                g.name = body.name.trim()
                const { owner: o, ...out } = g
                return json(200, out)
            }
            if (method === 'DELETE') {
                db.groups = db.groups.filter((x) => x !== g)
                db.people = db.people.filter((p) => p.groupId !== g.id)
                db.expenses = db.expenses.filter((x) => x.groupId !== g.id)
                return json(200, { ok: true })
            }
            return json(200, rest)
        }

        if (path.startsWith('/api/people') && method === 'GET') {
            const gid = u.searchParams.get('groupId')
            if (!myGroup(user, gid)) return json(404, { message: 'Group not found' })
            return json(200, db.people.filter((p) => p.groupId === gid))
        }
        if (path === '/api/people' && method === 'POST') {
            if (!myGroup(user, body.groupId)) return json(404, { message: 'Group not found' })
            if (db.people.some((p) => p.groupId === body.groupId && p.name.toLowerCase() === body.name.toLowerCase()))
                return json(409, { message: 'That name is already in this group' })
            const p = { id: newId(), name: body.name, groupId: body.groupId }
            db.people.push(p)
            return json(201, p)
        }
        m = /^\/api\/people\/(\w+)$/.exec(path)
        if (m && method === 'DELETE') {
            db.people = db.people.filter((p) => p.id !== m[1])
            return json(200, { ok: true })
        }

        if (path.startsWith('/api/expenses') && method === 'GET') {
            const gid = u.searchParams.get('groupId')
            if (!myGroup(user, gid)) return json(404, { message: 'Group not found' })
            return json(200, db.expenses.filter((x) => x.groupId === gid))
        }
        if (path === '/api/expenses' && method === 'POST') {
            if (!myGroup(user, body.groupId)) return json(404, { message: 'Group not found' })
            const e = { ...body, id: newId() }
            db.expenses.unshift(e)
            return json(201, e)
        }
        m = /^\/api\/expenses\/(\w+)$/.exec(path)
        if (m && method === 'DELETE') {
            db.expenses = db.expenses.filter((x) => x.id !== m[1])
            return json(200, { ok: true })
        }

        return json(404, { message: 'Route not found' })
    }

    server.install = (vi) => vi.stubGlobal('fetch', vi.fn(handle))
    return server
}