import { useState } from 'react'
import { downloadCsv, printReport, shareOnWhatsApp, summaryText } from '../utils/report.js'

export default function ExportButtons({ group, summary, total }) {
    const [message, setMessage] = useState('')

    const handlePdf = () => {
        const opened = printReport(group, summary, total)
        setMessage(opened ? '' : 'Your browser blocked the pop-up. Allow pop-ups for this site and try again.')
    }

    return (
        <section className="mt-7">
            <h2>Share and export</h2>
            <div className="mt-2 grid gap-3">
                <button className="btn" onClick={() => shareOnWhatsApp(summaryText(group, summary, total))}>Share on WhatsApp</button>
                <button className="btn" onClick={() => downloadCsv(group, summary)}>Download CSV</button>
                <button className="btn" onClick={handlePdf}>Print or save as PDF</button>
            </div>
            {message && <p role="alert" className="mt-3 font-semibold text-chilli">{message}</p>}
        </section>
    )
}