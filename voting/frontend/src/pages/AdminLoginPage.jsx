import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api/axios'
import toast from 'react-hot-toast'

export default function AdminLoginPage() {
    const [form, setForm] = useState({ username: '', password: '' })
    const [loading, setLoading] = useState(false)
    const { saveToken } = useAuth()
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const res = await authAPI.adminLogin(form.username, form.password)
            saveToken(res.data.token)
            toast.success('Admin login successful!')
            navigate('/admin')
        } catch (err) {
            toast.error(err.response?.data?.message || 'Invalid admin credentials')
        } finally { setLoading(false) }
    }

    return (
        <div className="auth-page">
            <div className="auth-box">
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🛡️</div>
                    <h1>Admin Portal</h1>
                    <p>Secure administrative access</p>
                </div>

                <div className="card animate-fadeUp">
                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <label>Username</label>
                            <input
                                className="input"
                                type="text"
                                required
                                value={form.username}
                                onChange={e => setForm({ ...form, username: e.target.value })}
                            />
                        </div>
                        <div className="input-group">
                            <label>Password</label>
                            <input
                                className="input"
                                type="password"
                                required
                                value={form.password}
                                onChange={e => setForm({ ...form, password: e.target.value })}
                            />
                        </div>

                        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
                            {loading ? 'Authenticating…' : 'Login as Admin'}
                        </button>
                    </form>
                    <div className="divider" />
                    <button className="btn btn-outline btn-full btn-sm" onClick={() => navigate('/login')}>
                        Return to Voter Login
                    </button>
                </div>
            </div>
        </div>
    )
}
