import Totals from './Totals.jsx'
import Charts from './Charts.jsx'
import Balances from './Balances.jsx'
import ExportButtons from './ExportButtons.jsx'

export default function Summary({ group, expenses, summary, payments, onSettle, onUndo }) {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0)

    return (
        <>
            <Totals expenses={expenses} summary={summary} />
            <Charts expenses={expenses} summary={summary} />
            <Balances summary={summary} payments={payments} onSettle={onSettle} onUndo={onUndo} />
            <ExportButtons group={group} summary={summary} total={total} />
        </>
    )
}