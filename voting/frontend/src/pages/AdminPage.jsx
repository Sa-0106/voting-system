import { useState, useEffect } from 'react'
import { electionAPI, voterAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function AdminPage() {
    const [tab, setTab] = useState('elections') // elections | voters | system
    const [elections, setElections] = useState([])
    const [voters, setVoters] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.all([
            electionAPI.list(),
            voterAPI.listVoters(),
        ]).then(([elRes, vRes]) => {
            setElections(elRes.data.elections)
            setVoters(vRes.data.voters)
        }).catch(() => toast.error('Failed to load data'))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <div className="loading-page"><div className="spinner" /></div>

    return (
        <div className="main-content animate-fadeIn">
            <div className="page-header">
                <h1>🛡️ Control Panel</h1>
                <p>Manage voters, elections, and monitor system health.</p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem' }}>
                <button className={`btn ${tab === 'elections' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('elections')}>
                    Elections ({elections.length})
                </button>
                <button className={`btn ${tab === 'voters' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('voters')}>
                    Voters ({voters.length})
                </button>
            </div>

            {tab === 'elections' && (
                <div className="card animate-fadeUp">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2>Elections</h2>
                        <button className="btn btn-primary btn-sm">+ New Election</button>
                    </div>
                    <div style={{ display: 'grid', gap: '0.75rem' }}>
                        {elections.map(el => (
                            <div key={el.id} className="card" style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <div>
                                        <strong>{el.title}</strong>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status: {el.status} | Votes: {el.total_votes}</div>
                                    </div>
                                    <div>
                                        <button className="btn btn-outline btn-sm">Edit</button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'voters' && (
                <div className="card animate-fadeUp">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2>Registered Voters</h2>
                        <button className="btn btn-primary btn-sm">+ Register Voter</button>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                                <th style={{ padding: '0.75rem' }}>NAME</th>
                                <th style={{ padding: '0.75rem' }}>VOTER ID</th>
                                <th style={{ padding: '0.75rem' }}>FACE</th>
                                <th style={{ padding: '0.75rem' }}>FINGERPRINT</th>
                            </tr>
                        </thead>
                        <tbody>
                            {voters.map(v => (
                                <tr key={v.id} style={{ borderTop: '1px solid var(--glass-border)' }}>
                                    <td style={{ padding: '1rem 0.75rem' }}>{v.full_name}</td>
                                    <td style={{ padding: '1rem 0.75rem' }}>{v.voter_id}</td>
                                    <td style={{ padding: '1rem 0.75rem' }}>{v.is_face_enrolled ? '✅' : '❌'}</td>
                                    <td style={{ padding: '1rem 0.75rem' }}>{v.is_fingerprint_enrolled ? '✅' : '❌'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
