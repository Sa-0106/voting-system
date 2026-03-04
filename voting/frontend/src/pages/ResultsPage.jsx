import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { voteAPI } from '../api/axios'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import toast from 'react-hot-toast'

export default function ResultsPage() {
    const { electionId } = useParams()
    const navigate = useNavigate()
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)

    const fetchResults = () => {
        voteAPI.getResults(electionId)
            .then(r => setData(r.data))
            .catch(() => toast.error('Failed to load results'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        fetchResults()
        // Poll for results every 30s if election is active
        const interval = setInterval(() => {
            if (data?.election?.status === 'active') fetchResults()
        }, 30000)
        return () => clearInterval(interval)
    }, [electionId, data?.election?.status])

    if (loading) return <div className="loading-page"><div className="spinner" /><p>Calculating results…</p></div>
    if (!data) return null

    const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

    return (
        <div className="main-content animate-fadeIn">
            <button className="btn btn-outline btn-sm" style={{ marginBottom: '1.5rem' }} onClick={() => navigate('/dashboard')}>
                ← Back to Elections
            </button>

            <div className="page-header" style={{ textAlign: 'center' }}>
                <h1 style={{ marginBottom: '0.5rem' }}>{data.election.title} – Results</h1>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
                    <span className={`badge badge-${data.election.status}`}>{data.election.status}</span>
                    <p style={{ margin: 0 }}>Total Votes Cast: <strong>{data.totalVotes}</strong></p>
                </div>
            </div>

            <div className="card" style={{ height: 400, marginBottom: '2rem', padding: '2rem 1rem 1rem' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.results} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                        <XAxis dataKey="full_name" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                        <Tooltip
                            contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--glass-border)', borderRadius: '8px' }}
                            itemStyle={{ color: 'var(--accent-light)' }}
                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                        />
                        <Bar dataKey="vote_count" radius={[6, 6, 0, 0]} barSize={50}>
                            {data.results.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="card">
                <h3 style={{ marginBottom: '1.5rem' }}>Detailed Breakdown</h3>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <th style={{ padding: '1rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>CANDIDATE</th>
                                <th style={{ padding: '1rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>PARTY</th>
                                <th style={{ padding: '1rem 0', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'right' }}>VOTES</th>
                                <th style={{ padding: '1rem 0', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'right' }}>PERCENTAGE</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.results.map((r, i) => (
                                <tr key={r.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                    <td style={{ padding: '1.25rem 0', fontWeight: 600 }}>{r.full_name}</td>
                                    <td style={{ padding: '1.25rem 0', color: 'var(--text-secondary)' }}>{r.party || 'Independent'}</td>
                                    <td style={{ padding: '1.25rem 0', textAlign: 'right', fontWeight: 700, color: 'var(--accent-light)' }}>{r.vote_count}</td>
                                    <td style={{ padding: '1.25rem 0', textAlign: 'right' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem' }}>
                                            <div style={{ width: 80, height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 99, overflow: 'hidden' }}>
                                                <div style={{ width: `${r.percentage}%`, height: '100%', background: COLORS[i % COLORS.length] }} />
                                            </div>
                                            <span style={{ fontSize: '0.85rem', minWidth: 45 }}>{r.percentage}%</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
