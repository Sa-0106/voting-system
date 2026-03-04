import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function FingerprintPage() {
    const [status, setStatus] = useState('idle') // idle | requesting | success | error
    const [loading, setLoading] = useState(false)
    const { saveToken } = useAuth()
    const navigate = useNavigate()

    const startFingerprint = async () => {
        setStatus('requesting')
        setLoading(true)
        try {
            // 1. Get WebAuthn challenge options from backend
            const optRes = await authAPI.webAuthnOptions()
            const opts = optRes.data

            // 2. Create a PublicKeyCredential via WebAuthn browser API
            const credential = await navigator.credentials.create({
                publicKey: {
                    challenge: Uint8Array.from(atob(opts.challenge), c => c.charCodeAt(0)),
                    rp: opts.rp,
                    user: {
                        id: new TextEncoder().encode(opts.user.id),
                        name: opts.user.name,
                        displayName: opts.user.displayName,
                    },
                    pubKeyCredParams: opts.pubKeyCredParams,
                    timeout: opts.timeout,
                    attestation: opts.attestation,
                    authenticatorSelection: {
                        authenticatorAttachment: 'platform',
                        requireResidentKey: false,
                        userVerification: 'required',
                    },
                },
            })

            // 3. Encode credential ID and send for verification
            const credentialId = btoa(String.fromCharCode(...new Uint8Array(credential.rawId)))
            const res = await authAPI.verifyFingerprint(credentialId)
            saveToken(res.data.token)
            setStatus('success')
            toast.success('Fingerprint verified! Welcome.')
            setTimeout(() => navigate('/dashboard'), 1000)
        } catch (err) {
            setStatus('error')
            const msg = err?.name === 'NotAllowedError'
                ? 'Fingerprint authentication was cancelled or timed out.'
                : err?.name === 'NotSupportedError'
                    ? 'Your device does not support biometric authentication.'
                    : err.response?.data?.message || 'Fingerprint verification failed'
            toast.error(msg)
        } finally { setLoading(false) }
    }

    const icons = { idle: '👆', requesting: '⏳', success: '✅', error: '❌' }
    const colors = {
        idle: 'var(--accent)',
        requesting: 'var(--warning)',
        success: 'var(--success)',
        error: 'var(--danger)',
    }

    return (
        <div className="auth-page">
            <div className="auth-box">
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🔐</div>
                    <h1 style={{ fontSize: '1.8rem', marginBottom: '0.35rem' }}>Fingerprint Verification</h1>
                    <p style={{ fontSize: '0.9rem' }}>Use your device biometrics to complete authentication</p>
                </div>

                <div className="steps" style={{ marginBottom: '1.75rem' }}>
                    {[
                        { label: 'OTP', n: 1, s: 'done' },
                        { label: 'Face', n: 2, s: 'done' },
                        { label: 'Fingerprint', n: 3, s: 'active' },
                    ].map(({ label, n, s }) => (
                        <div className="step" key={n}>
                            <div className={`step-dot ${s}`}>{s === 'done' ? '✓' : n}</div>
                            <div className={`step-label ${s}`}>{label}</div>
                        </div>
                    ))}
                </div>

                <div className="card animate-fadeUp" style={{ textAlign: 'center' }}>
                    {/* Fingerprint pulse animation */}
                    <div style={{
                        width: 120, height: 120, borderRadius: '50%',
                        border: `3px solid ${colors[status]}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '1rem auto 1.5rem',
                        fontSize: '3rem',
                        boxShadow: status === 'requesting'
                            ? `0 0 0 12px rgba(245,158,11,0.1), 0 0 30px rgba(245,158,11,0.2)`
                            : status === 'success'
                                ? `0 0 30px rgba(16,185,129,0.3)`
                                : `0 0 20px rgba(99,102,241,0.2)`,
                        transition: 'all 0.3s ease',
                        animation: status === 'requesting' ? 'pulse-ring 1.2s ease-in-out infinite' : 'none',
                    }}>
                        {icons[status]}
                    </div>

                    {status === 'idle' && (
                        <>
                            <h3 style={{ marginBottom: '0.5rem' }}>Ready to authenticate</h3>
                            <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                                Click below and follow your device's biometric prompt (Windows Hello, Touch ID, etc.)
                            </p>
                            <button className="btn btn-primary btn-full btn-lg" onClick={startFingerprint}>
                                🖐 Authenticate with Fingerprint
                            </button>
                        </>
                    )}
                    {status === 'requesting' && (
                        <p style={{ color: 'var(--warning)', fontWeight: 600 }}>
                            Waiting for biometric confirmation…
                        </p>
                    )}
                    {status === 'success' && (
                        <p style={{ color: 'var(--success)', fontWeight: 600, fontSize: '1.1rem' }}>
                            ✓ Authentication complete! Redirecting…
                        </p>
                    )}
                    {status === 'error' && (
                        <>
                            <p style={{ color: 'var(--danger)', marginBottom: '1rem', fontWeight: 500 }}>
                                Authentication failed. Please try again.
                            </p>
                            <button className="btn btn-primary btn-full" onClick={startFingerprint}>
                                Retry
                            </button>
                        </>
                    )}

                    <div className="divider" />
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        🔒 Your biometric data never leaves this device (WebAuthn / FIDO2)
                    </p>
                </div>
            </div>
        </div>
    )
}
