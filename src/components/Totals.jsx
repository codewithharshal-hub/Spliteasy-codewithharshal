import { formatMoney } from '../utils/calculations.js'

export default function Totals({ expenses, summary }) {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0)

  return (
    <section>
      <h2>Total spent</h2>
      <p className="font-display text-4xl font-extrabold text-chilli">{formatMoney(total)}</p>
      <table className="mt-3 w-full text-left">
        <thead>
          <tr className="border-b-2 border-ink"><th>Friend</th><th>Paid</th><th>Share</th></tr>
        </thead>
        <tbody>
          {summary.map((p) => (
            <tr key={p.id} className="border-b border-dashed border-ink/30">
              <td className="py-2">{p.name}</td>
              <td>{formatMoney(p.paid)}</td>
              <td>{formatMoney(p.share)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}