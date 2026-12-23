import { useRef, useState } from 'react'
import { formatMoney, getSettlements } from '../utils/calculations.js'

export default function SettleUp({ summary, expenses, payments = [], onSettle, onUndo }) {
    const settlements = getSettlements(summary)
    const nameOf = (id) => summary.find((p) => p.id === id)?.name ?? 'Someone'
    const left = settlements.reduce((sum, s) => sum + s.amount, 0)

    // One action at a time, so a double click cannot save the same payment twice
    const working = useRef(false)
    const [busyId, setBusyId] = useState(null)
    const once = async (id, action) => {
        if (working.current) return
        working.current = true
        setBusyId(id)
        try {
            await action()
        } finally {
            working.current = false
            setBusyId(null)
        }
    }

    return (
        <section>
            <h2>Settle up</h2>

            {expenses.length === 0 ? (
                <p>No expenses yet. Add one and the payments show up here.</p>
            ) : settlements.length === 0 ? (
                <p className="font-semibold text-good">All settled up.</p>
            ) : (
                <p>
                    {settlements.length} {settlements.length === 1 ? 'payment' : 'payments'} settle everything.
                    <span className="font-semibold"> {formatMoney(left)} left to pay.</span>
                </p>
            )}

            <ul className="mt-3">
                {settlements.map((s) => {
                    const id = s.fromId + s.toId
                    return (
                        <li key={id} className="row">
                            <div>
                                <p>{s.from} pays {s.to}</p>
                                <p className="font-display text-xl font-extrabold">{formatMoney(s.amount)}</p>
                            </div>
                            <button
                                className="btn shrink-0 whitespace-nowrap py-1 text-sm disabled:cursor-wait disabled:opacity-60"
                                aria-label={`Mark ${s.from} paid ${s.to}`}
                                disabled={busyId !== null}
                                onClick={() => once(id, () => onSettle({ from: s.fromId, to: s.toId, amount: s.amount }))}
                            >
                                {busyId === id ? 'Saving' : 'Mark paid'}
                            </button>
                        </li>
                    )
                })}
            </ul>

            {payments.length > 0 && (
                <>
                    <h2 className="mt-7">Payments made</h2>
                    <ul>
                        {payments.map((p) => (
                            <li key={p.id} className="row">
                                <span>{nameOf(p.from)} paid {nameOf(p.to)} {formatMoney(p.amount)}</span>
                                <button
                                    className="shrink-0 text-sm font-semibold text-chilli underline disabled:opacity-60"
                                    disabled={busyId !== null}
                                    onClick={() => once(p.id, () => onUndo(p.id))}
                                >
                                    Undo
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    )
}