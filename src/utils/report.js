import { categoryOf, formatMoney, getSettlements, getShares } from './calculations.js'

const rupees = (paise) => (paise / 100).toFixed(2)
const fileName = (group) => (group.name || '').replace(/[^\w-]+/g, '-') || 'spliteasy'
const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const balanceText = (p) =>
    p.balance > 0 ? `gets back ${formatMoney(p.balance)}` : p.balance < 0 ? `owes ${formatMoney(-p.balance)}` : 'settled'

export function summaryText(group, summary, total) {
    const settlements = getSettlements(summary)
    const lines = [`*${group.name || 'SplitEasy'}*`, `Total spent: ${formatMoney(total)}`, '', 'Balances']
    summary.forEach((p) => lines.push(`${p.name}: ${balanceText(p)}`))
    lines.push('', 'Who pays whom')
    if (settlements.length === 0) lines.push('All settled up')
    settlements.forEach((s) => lines.push(`${s.from} pays ${s.to} ${formatMoney(s.amount)}`))
    return lines.join('\n')
}

export function shareOnWhatsApp(text) {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
}

function download(filename, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// A leading = + - @ can run as a formula in Excel, so we neutralise it
const csvCell = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@]/.test(s)) s = `'${s}`
    return `"${s.replaceAll('"', '""')}"`
}

export function downloadCsv(group, summary) {
    const nameOf = (id) => summary.find((p) => p.id === id)?.name ?? ''
    const rows = [['Date', 'Description', 'Category', 'Paid by', 'Amount (INR)', 'Split']]
    group.expenses.forEach((e) =>
        rows.push([
            e.date || '',
            e.title,
            categoryOf(e.category).label,
            nameOf(e.paidBy),
            rupees(e.amount),
            Object.entries(getShares(e)).map(([id, a]) => `${nameOf(id)} ${rupees(a)}`).join('; '),
        ])
    )
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n')
    download(`${fileName(group)}.csv`, csv, 'text/csv;charset=utf-8')
}

// Opens a clean page and the browser's print dialog, where "Save as PDF" is an option
export function printReport(group, summary, total) {
    const w = window.open('', '_blank')
    if (!w) return false
    const nameOf = (id) => summary.find((p) => p.id === id)?.name ?? ''
    const settlements = getSettlements(summary)

    const expenseRows = group.expenses
        .map(
            (e) =>
                `<tr><td>${esc(e.date || '')}</td><td>${esc(e.title)}</td><td>${esc(categoryOf(e.category).label)}</td><td>${esc(nameOf(e.paidBy))}</td><td class="r">${esc(formatMoney(e.amount))}</td></tr>`
        )
        .join('')
    const balanceRows = summary.map((p) => `<tr><td>${esc(p.name)}</td><td class="r">${esc(balanceText(p))}</td></tr>`).join('')
    const payRows =
        settlements.map((s) => `<tr><td>${esc(s.from)} pays ${esc(s.to)}</td><td class="r">${esc(formatMoney(s.amount))}</td></tr>`).join('') ||
        '<tr><td colspan="2">All settled up</td></tr>'

    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(group.name || 'SplitEasy')}</title>
<style>body{font-family:system-ui,sans-serif;max-width:700px;margin:24px auto;padding:0 16px;color:#1c1a17}
h1{margin-bottom:0}h2{margin-top:28px}table{width:100%;border-collapse:collapse}
td,th{padding:6px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right}</style></head><body>
<h1>${esc(group.name || 'SplitEasy')}</h1><p>Total spent: <strong>${esc(formatMoney(total))}</strong></p>
<h2>Expenses</h2><table><tr><th>Date</th><th>Description</th><th>Category</th><th>Paid by</th><th class="r">Amount</th></tr>${expenseRows}</table>
<h2>Balances</h2><table>${balanceRows}</table>
<h2>Who pays whom</h2><table>${payRows}</table></body></html>`)
    w.document.close()
    w.focus()
    w.print()
    return true
}