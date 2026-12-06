import { CATEGORIES, categoryOf, formatMoney } from '../utils/calculations.js'

function Bars({ rows }) {
    const max = Math.max(...rows.map((r) => r.value), 1)
    return (
        <ul className="mt-2 space-y-3">
            {rows.map((r) => (
                <li key={r.label}>
                    <div className="flex justify-between gap-3 text-sm font-semibold">
                        <span>{r.label}</span>
                        <span>{formatMoney(r.value)}</span>
                    </div>
                    <div className="mt-1 h-3 rounded-full bg-ink/10">
                        <div className="h-3 rounded-full bg-chilli" style={{ width: `${(r.value / max) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    )
}

export default function Charts({ expenses, summary }) {
    if (expenses.length === 0) return null

    const byCategory = CATEGORIES.map((c) => ({
        label: `${c.emoji} ${c.label}`,
        value: expenses.filter((e) => categoryOf(e.category).id === c.id).reduce((sum, e) => sum + e.amount, 0),
    })).filter((r) => r.value > 0)

    const byPerson = summary.map((p) => ({ label: p.name, value: p.paid })).filter((r) => r.value > 0)

    return (
        <section className="mt-7">
            <h2>Where the money went</h2>
            <Bars rows={byCategory} />
            <h3 className="mt-6 font-display text-xl font-extrabold">Who paid</h3>
            <Bars rows={byPerson} />
        </section>
    )
}