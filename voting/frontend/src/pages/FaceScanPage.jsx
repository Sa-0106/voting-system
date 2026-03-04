import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Webcam from 'react-webcam'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function FaceScanPage() {
    const webcamRef = useRef(null)
    const [capturing, setCapturing] = useState(false)
    const [preview, setPreview] = useState(null)
    const [loading, setLoading] = useState(false)
    const { saveToken } = useAuth()
    const navigate = useNavigate()

    const capture = useCallback(() => {
        if (!webcamRef.current) return
        const img = webcamRef.current.getScreenshot()
        setPreview(img)
    }, [webcamRef])

    const retake = () => setPreview(null)

    const verify = async () => {
        if (!preview) return
        setLoading(true)
        try {
            // Convert base64 to blob
            const blob = await (await fetch(preview)).blob()
            const form = new FormData()
            form.append('photo', blob, 'face.jpg')

            const res = await authAPI.verifyFace(form)
            saveToken(res.data.token)
            toast.success(`Face matched! Confidence: ${res.data.confidence}%`)
            navigate('/fingerprint')
        } catch (err) {
            toast.error(err.response?.data?.message || 'Face not recognized. Please try again.')
            setPreview(null)
        } finally { setLoading(false) }
    }

    return (
        <div className="auth-page">
            <div className="auth-box" style={{ maxWidth: 520 }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>👁️</div>
                    <h1 style={{ fontSize: '1.8rem', marginBottom: '0.35rem' }}>Face Verification</h1>
                    <p style={{ fontSize: '0.9rem' }}>Look directly at the camera and click Capture</p>
                </div>

                <div className="steps" style={{ marginBottom: '1.75rem' }}>
                    {[
                        { label: 'OTP', n: 1, s: 'done' },
                        { label: 'Face', n: 2, s: 'active' },
                        { label: 'Fingerprint', n: 3, s: 'pending' },
                    ].map(({ label, n, s }) => (
                        <div className="step" key={n}>
                            <div className={`step-dot ${s}`}>{s === 'done' ? '✓' : n}</div>
                            <div className={`step-label ${s}`}>{label}</div>
                        </div>
                    ))}
                </div>

                <div className="card animate-fadeUp">
                    <div className="webcam-wrapper" style={{ marginBottom: '1.25rem' }}>
                        {preview ? (
                            <img src={preview} alt="Captured" style={{ width: '100%', borderRadius: 'var(--radius-lg)', display: 'block' }} />
                        ) : (
                            <>
                                <Webcam
                                    ref={webcamRef}
                                    audio={false}
                                    screenshotFormat="image/jpeg"
                                    screenshotQuality={0.9}
                                    videoConstraints={{ facingMode: 'user', width: 480, height: 360 }}
                                    style={{ width: '100%', display: 'block' }}
                                />
                                <div className="webcam-overlay">
                                    <div className="face-ring" />
                                </div>
                            </>
                        )}
                    </div>

                    <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
                        💡 Align your face inside the ring · Avoid backlighting
                    </div>

                    {!preview ? (
                        <button className="btn btn-primary btn-full btn-lg" onClick={capture}>
                            📸 Capture Photo
                        </button>
                    ) : (
                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <button className="btn btn-outline" style={{ flex: 1 }} onClick={retake} disabled={loading}>
                                ↺ Retake
                            </button>
                            <button className="btn btn-primary" style={{ flex: 2 }} onClick={verify} disabled={loading}>
                                {loading
                                    ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Verifying…</>
                                    : '✓ Verify Face →'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
