import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function OtpPage() {
    const [otp, setOtp] = useState(['', '', '', '', '', ''])
    const [loading, setLoading] = useState(false)
    const [resendCd, setResendCd] = useState(30)
    const refs = Array.from({ length: 6 }, () => useRef(null))
    const { saveToken, setVoterInfo } = useAuth()
    const navigate = useNavigate()
    const { state } = useLocation()
    const phone = state?.phone || ''

    // Countdown timer
    useEffect(() => {
        if (resendCd <= 0) return
        const t = setInterval(() => setResendCd(c => c - 1), 1000)
        return () => clearInterval(t)
    }, [resendCd])

    if (!phone) { navigate('/login'); return null }

    const handleKey = (idx, e) => {
        if (e.key === 'Backspace') {
            if (!otp[idx] && idx > 0) refs[idx - 1].current?.focus()
            const next = [...otp]; next[idx] = ''; setOtp(next)
            return
        }
        if (!/^\d$/.test(e.key)) return
        const next = [...otp]; next[idx] = e.key; setOtp(next)
        if (idx < 5) refs[idx + 1].current?.focus()
    }

    const handlePaste = (e) => {
        const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
        if (paste.length === 6) {
            setOtp(paste.split(''))
            refs[5].current?.focus()
        }
    }

    const handleVerify = async (e) => {
        e.preventDefault()
        const code = otp.join('')
        if (code.length < 6) { toast.error('Enter the complete 6-digit OTP'); return }
        setLoading(true)
        try {
            const res = await authAPI.verifyOTP(phone, code)
            saveToken(res.data.token)
            setVoterInfo(res.data.voter)
            toast.success('OTP verified! Proceeding to face scan…')
            navigate('/face-scan')
        } catch (err) {
            toast.error(err.response?.data?.message || 'Invalid OTP')
            setOtp(['', '', '', '', '', ''])
            refs[0].current?.focus()
        } finally { setLoading(false) }
    }

    const handleResend = async () => {
        try {
            await authAPI.sendOTP(phone)
            toast.success('New OTP sent!')
            setResendCd(30)
            setOtp(['', '', '', '', '', ''])
            refs[0].current?.focus()
        } catch { toast.error('Failed to resend') }
    }

    return (
        <div className="auth-page">
            <div className="auth-box">
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📱</div>
                    <h1 style={{ marginBottom: '0.35rem', fontSize: '1.8rem' }}>Verify OTP</h1>
                    <p style={{ fontSize: '0.9rem' }}>
                        Code sent to <strong style={{ color: 'var(--text-primary)' }}>+91 {phone}</strong>
                    </p>
                </div>

                <div className="steps" style={{ marginBottom: '2rem' }}>
                    {[
                        { label: 'OTP', n: 1, s: 'active' },
                        { label: 'Face', n: 2, s: 'pending' },
                        { label: 'Fingerprint', n: 3, s: 'pending' },
                    ].map(({ label, n, s }) => (
                        <div className="step" key={n}>
                            <div className={`step-dot ${s}`}>{s === 'done' ? '✓' : n}</div>
                            <div className={`step-label ${s}`}>{label}</div>
                        </div>
                    ))}
                </div>

                <div className="card animate-fadeUp">
                    <form onSubmit={handleVerify}>
                        <div className="otp-row" onPaste={handlePaste}>
                            {otp.map((d, i) => (
                                <input
                                    key={i}
                                    ref={refs[i]}
                                    className={`otp-digit ${d ? 'filled' : ''}`}
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={1}
                                    value={d}
                                    onKeyDown={(e) => handleKey(i, e)}
                                    onChange={() => { }}
                                    autoFocus={i === 0}
                                />
                            ))}
                        </div>

                        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
                            {loading
                                ? <><span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> Verifying…</>
                                : 'Verify OTP →'}
                        </button>
                    </form>

                    <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                        {resendCd > 0
                            ? <>Resend OTP in <strong style={{ color: 'var(--accent-light)' }}>{resendCd}s</strong></>
                            : <button onClick={handleResend} className="btn btn-outline btn-sm">Resend OTP</button>
                        }
                    </p>
                </div>
            </div>
        </div>
    )
}
