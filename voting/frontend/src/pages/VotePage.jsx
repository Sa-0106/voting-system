import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { electionAPI, voteAPI, voterAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function VotePage() {
    const { electionId } = useParams()
    const navigate = useNavigate()
    const [election, setElection] = useState(null)
    const [selected, setSelected] = useState(null)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [alreadyVoted, setAlreadyVoted] = useState(false)
    const [confirmed, setConfirmed] = useState(false)

    useEffect(() => {
        Promise.all([
            electionAPI.getOne(electionId),
            voterAPI.eligibility(electionId),
        ]).then(([elRes, eligRes]) => {
            setElection(elRes.data.election)
            if (eligRes.data.alreadyVoted) setAlreadyVoted(true)
            if (elRes.data.election.status !== 'active') toast.error('This election is not currently active')
        }).catch(() => toast.error('Failed to load election'))
            .finally(() => setLoading(false))
    }, [electionId])

    const handleCast = async () => {
        if (!selected) { toast.error('Please select a candidate first'); return }
        if (!confirmed) { setConfirmed(true); return }
        setSubmitting(true)
        try {
            await voteAPI.castVote(Number(electionId), selected)
            toast.success('🎉 Your vote has been recorded!')
            navigate(`/results/${electionId}`)
        } catch (err) {
            if (err.response?.status === 409) {
                toast.error('You have already voted in this election')
                setAlreadyVoted(true)
            } else {
                toast.error(err.response?.data?.message || 'Failed to cast vote')
            }
        } finally { setSubmitting(false) }
    }

    if (loading) return <div className="loading-page"><div className="spinner" /><p>Loading…</p></div>
    if (!election) return null

    const selectedCandidate = election.candidates?.find(c => c.id === selected)

    return (
        <div className="main-content animate-fadeIn">
            <button className="btn btn-outline btn-sm" style={{ marginBottom: '1.5rem' }} onClick={() => navigate('/dashboard')}>
                ← Back
            </button>
            <div className="page-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <h1>{election.title}</h1>
                    <span className={`badge badge-${election.status}`}>{election.status}</span>
                </div>
                {election.description && <p style={{ marginTop: '0.35rem' }}>{election.description}</p>}
            </div>

            {alreadyVoted ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
                    <h2>You have already voted!</h2>
                    <p style={{ marginBottom: '1.5rem' }}>Your vote has been recorded for this election.</p>
                    <button className="btn btn-primary" onClick={() => navigate(`/results/${electionId}`)}>
                        View Results →
                    </button>
                </div>
            ) : (
                <>
                    <h3 style={{ marginBottom: '1.25rem', color: 'var(--text-secondary)' }}>
                        Select your candidate ({election.candidates?.length} candidates)
                    </h3>
                    <div className="candidate-grid" style={{ marginBottom: '2rem' }}>
                        {election.candidates?.map((c) => (
                            <div
                                key={c.id}
                                className={`candidate-card ${selected === c.id ? 'selected' : ''}`}
                                onClick={() => { setSelected(c.id); setConfirmed(false) }}
                            >
                                {selected === c.id && <div className="candidate-selected-ring">✓</div>}
                                <div className="candidate-avatar">
                                    {c.photo_url
                                        ? <img src={c.photo_url} alt={c.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                        : c.symbol || '🧑'
                                    }
                                </div>
                                <h3 style={{ marginBottom: '0.25rem' }}>{c.full_name}</h3>
                                <p style={{ fontSize: '0.85rem' }}>{c.party || 'Independent'}</p>
                            </div>
                        ))}
                    </div>

                    {/* Confirmation step */}
                    {confirmed && selectedCandidate && (
                        <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
                            ⚠️ Confirm your vote for <strong>{selectedCandidate.full_name}</strong> ({selectedCandidate.party || 'Independent'})?
                            This action <strong>cannot be undone</strong>.
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '0.75rem', maxWidth: 400 }}>
                        {confirmed && (
                            <button className="btn btn-outline" onClick={() => setConfirmed(false)} disabled={submitting} style={{ flex: 1 }}>
                                Cancel
                            </button>
                        )}
                        <button
                            className="btn btn-primary btn-lg"
                            style={{ flex: 2 }}
                            onClick={handleCast}
                            disabled={!selected || submitting || election.status !== 'active'}
                        >
                            {submitting
                                ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Submitting…</>
                                : confirmed ? '🗳️ Confirm Vote' : 'Cast Vote →'}
                        </button>
                    </div>
                </>
            )}
        </div>
    )
}
