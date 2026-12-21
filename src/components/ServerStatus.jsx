export default function ServerStatus({ status, error, onRetry }) {
    if (status === 'loading')
        return <p role="status">Loading your group. The first load can take a minute if the server was asleep.</p>

    return (
        <section>
            <h2>Can't load data</h2>
            <p className="mb-3">{error}</p>
            <button className="btn" onClick={onRetry}>Try again</button>
        </section>
    )
}