import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { electionAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function DashboardPage() {
    const [elections, setElections] = useState([])
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()

    useEffect(() => {
        electionAPI.list()
            .then(r => setElections(r.data.elections))
            .catch(() => toast.error('Failed to load elections'))
            .finally(() => setLoading(false))
    }, [])

    const active = elections.filter(e => e.status === 'active')
    const others = elections.filter(e => e.status !== 'active')

    if (loading) return (
        <div className="loading-page">
            <div className="spinner" />
            <p>Loading elections…</p>
        </div>
    )

    return (
        <div className="main-content animate-fadeIn">
            <div className="page-header">
                <h1>🗳️ Elections</h1>
                <p style={{ marginTop: '0.35rem' }}>Cast your vote securely. Each election allows one vote.</p>
            </div>

            {/* Stats */}
            <div className="stat-grid">
                <div className="stat-card">
                    <div className="stat-value">{elections.length}</div>
                    <div className="stat-label">Total Elections</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--success)' }}>{active.length}</div>
                    <div className="stat-label">Active Now</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--text-muted)' }}>{others.length}</div>
                    <div className="stat-label">Completed / Draft</div>
                </div>
            </div>

            {/* Active elections */}
            {active.length > 0 && (
                <>
                    <h2 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 8px var(--success)', animation: 'pulse-ring 1.5s ease infinite' }} />
                        Live Now
                    </h2>
                    <div style={{ display: 'grid', gap: '1rem', marginBottom: '2.5rem' }}>
                        {active.map(el => (
                            <ElectionCard key={el.id} el={el} onVote={() => navigate(`/vote/${el.id}`)} onResults={() => navigate(`/results/${el.id}`)} />
                        ))}
                    </div>
                </>
            )}

            {/* Other elections */}
            {others.length > 0 && (
                <>
                    <h2 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Other Elections</h2>
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {others.map(el => (
                            <ElectionCard key={el.id} el={el} onVote={null} onResults={() => navigate(`/results/${el.id}`)} />
                        ))}
                    </div>
                </>
            )}

            {elections.length === 0 && (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
                    <h3>No elections available</h3>
                    <p>Check back soon. Active elections will appear here.</p>
                </div>
            )}
        </div>
    )
}

function ElectionCard({ el, onVote, onResults }) {
    const fmt = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    return (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                    <h3 style={{ margin: 0 }}>{el.title}</h3>
                    <span className={`badge badge-${el.status}`}>{el.status}</span>
                </div>
                {el.description && <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>{el.description}</p>}
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    🕒 {fmt(el.start_time)} – {fmt(el.end_time)} &nbsp;·&nbsp; 🗳️ {el.total_votes} votes
                </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                {onVote && el.status === 'active' && (
                    <button className="btn btn-primary btn-sm" onClick={onVote}>Vote Now</button>
                )}
                <button className="btn btn-outline btn-sm" onClick={onResults}>Results</button>
            </div>
        </div>
    )
}
