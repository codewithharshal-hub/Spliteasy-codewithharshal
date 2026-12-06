import { makeId } from './id.js'

const read = (key, fallback) => {
    try {
        const saved = localStorage.getItem(key)
        return saved ? JSON.parse(saved) : fallback
    } catch {
        return fallback
    }
}

// First run: bring over whatever the older single-group version saved
export default function initialData() {
    const group = {
        id: makeId(),
        name: read('spliteasy-group', '') || 'My group',
        friends: read('spliteasy-friends', []),
        expenses: read('spliteasy-expenses', []),
        payments: [],
    }
    return { groups: [group], activeId: group.id }
}