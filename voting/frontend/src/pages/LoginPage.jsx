import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function LoginPage() {
    const [phone, setPhone] = useState('')
    const [loading, setLoading] = useState(false)
    const { saveToken, setVoterInfo } = useAuth()
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!/^\d{10}$/.test(phone)) {
            toast.error('Enter a valid 10-digit mobile number')
            return
        }
        setLoading(true)
        try {
            await authAPI.sendOTP(phone)
            toast.success('OTP sent to your mobile!')
            navigate('/otp', { state: { phone } })
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to send OTP')
        } finally { setLoading(false) }
    }

    return (
        <div className="auth-page">
            <div className="auth-box">
                {/* Hero */}
                <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                    <div style={{ fontSize: '3.5rem', marginBottom: '0.75rem' }}>🗳️</div>
                    <h1 style={{ marginBottom: '0.5rem' }}>SecureVote</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                        India's most secure biometric voting platform
                    </p>
                </div>

                {/* Step indicators */}
                <div className="steps" style={{ marginBottom: '2rem' }}>
                    {[
                        { label: 'OTP', n: 1, s: 'active' },
                        { label: 'Face', n: 2, s: 'pending' },
                        { label: 'Fingerprint', n: 3, s: 'pending' },
                    ].map(({ label, n, s }) => (
                        <div className="step" key={n}>
                            <div className={`step-dot ${s}`}>{n}</div>
                            <div className={`step-label ${s}`}>{label}</div>
                        </div>
                    ))}
                </div>

                <div className="card animate-fadeUp">
                    <h2 style={{ marginBottom: '0.35rem' }}>Welcome back</h2>
                    <p style={{ marginBottom: '1.75rem', fontSize: '0.9rem' }}>Enter your registered mobile number to begin</p>

                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <label htmlFor="phone-input">Mobile Number</label>
                            <div style={{ position: 'relative' }}>
                                <span style={{
                                    position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)',
                                    color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600,
                                }}>+91</span>
                                <input
                                    id="phone-input"
                                    className="input"
                                    type="tel"
                                    maxLength={10}
                                    placeholder="98765 43210"
                                    value={phone}
                                    onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                                    style={{ paddingLeft: '3rem' }}
                                    autoFocus
                                />
                            </div>
                        </div>

                        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
                            {loading ? <><span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> Sending…</> : 'Send OTP →'}
                        </button>
                    </form>

                    <div className="divider" />
                    <p style={{ textAlign: 'center', fontSize: '0.85rem' }}>
                        Admin?{' '}
                        <a href="/admin/login" style={{ color: 'var(--accent-light)', textDecoration: 'none', fontWeight: 600 }}>
                            Admin Login
                        </a>
                    </p>
                </div>

                <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    🔒 Protected by OTP · Face ID · Fingerprint
                </p>
            </div>
        </div>
    )
}
