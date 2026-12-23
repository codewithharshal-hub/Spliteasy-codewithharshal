import { formatMoney } from '../utils/calculations.js'

export default function Balances({ summary }) {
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
    </section>
  )
}