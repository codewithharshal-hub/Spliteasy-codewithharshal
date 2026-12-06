import { formatMoney } from '../utils/calculations.js'

export function Intro() {
    return (
        <aside className="hidden w-80 text-cream lg:block">
            <h1 className="-rotate-2 font-display text-6xl font-extrabold leading-[1.05] text-sign [text-shadow:4px_4px_0_var(--color-chilli)]">
                Keep the tab, keep the friends
            </h1>
            <p className="mt-6 text-xl">Trips, flatmates or canteen runs. Note who paid and we do the math.</p>
            <ol className="mt-6 list-decimal space-y-2 pl-5 text-lg marker:font-bold marker:text-sign">
                <li>Add at least 2 friends</li>
                <li>Log an expense and who paid</li>
                <li>See who pays whom</li>
            </ol>
        </aside>
    )
}

// A paper bill that fills itself from the real data
export function Parchi({ groupName, friends, expenses }) {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0)

    return (
        <aside className="hidden w-72 rotate-3 bg-paper p-6 shadow-2xl xl:block">
            <div className="mx-auto -mt-9 mb-4 h-7 w-24 -rotate-6 bg-sign/80" />
            <h2 className="text-center">{groupName || 'Group receipt'}</h2>            <p className="text-center">Friends: {friends.length}, expenses: {expenses.length}</p>
            <ul className="mt-4 border-t-2 border-dashed border-ink">
                {expenses.slice(0, 5).map((e) => (
                    <li key={e.id} className="row">
                        <span className="truncate">{e.title}</span>
                        <span>{formatMoney(e.amount)}</span>
                    </li>
                ))}
                {expenses.length === 0 && <li className="row">Nothing on the receipt yet</li>}
            </ul>
            {expenses.length > 5 && <p>and {expenses.length - 5} more</p>}
            <p className="mt-4 flex justify-between font-display text-2xl font-extrabold text-chilli">
                <span>Total</span>
                <span>{formatMoney(total)}</span>
            </p>
        </aside>
    )
}