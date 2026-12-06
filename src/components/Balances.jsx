import { formatMoney, getSettlements } from '../utils/calculations.js'

export default function Balances({ summary, payments = [], onSettle, onUndo }) {
  const settlements = getSettlements(summary)
  const nameOf = (id) => summary.find((p) => p.id === id)?.name ?? 'Someone'

  return (
    <section className="mt-7">
      <h2>Balances</h2>
      <ul>
        {summary.map((p) => (
          <li key={p.id} className="row">
            <span>{p.name}</span>
            <span className={`font-semibold ${p.balance > 0 ? 'text-good' : p.balance < 0 ? 'text-chilli' : ''}`}>
              {p.balance > 0 && `gets back ${formatMoney(p.balance)}`}
              {p.balance < 0 && `owes ${formatMoney(-p.balance)}`}
              {p.balance === 0 && 'settled'}
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-7">Who pays whom</h2>
      {settlements.length === 0 && <p>All settled up.</p>}
      <ul>
        {settlements.map((s) => (
          <li key={s.fromId + s.toId} className="row">
            <div>
              <p>{s.from} pays {s.to}</p>
              <p className="font-bold">{formatMoney(s.amount)}</p>
            </div>
            <button
              className="btn shrink-0 whitespace-nowrap py-1 text-sm"
              aria-label={`Mark ${s.from} paid ${s.to}`}
              onClick={() => onSettle({ from: s.fromId, to: s.toId, amount: s.amount })}
            >
              Mark paid
            </button>
          </li>
        ))}
      </ul>

      {payments.length > 0 && (
        <>
          <h2 className="mt-7">Payments made</h2>
          <ul>
            {payments.map((p) => (
              <li key={p.id} className="row">
                <span>{nameOf(p.from)} paid {nameOf(p.to)} {formatMoney(p.amount)}</span>
                <button className="shrink-0 text-sm font-semibold text-chilli underline" onClick={() => onUndo(p.id)}>Undo</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}