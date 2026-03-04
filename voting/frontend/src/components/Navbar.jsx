import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Navbar() {
    const { logout, isAdmin } = useAuth()
    const navigate = useNavigate()

    const handleLogout = () => {
        logout()
        toast.success('Logged out successfully')
        navigate('/login')
    }

    return (
        <nav className="navbar">
            <NavLink to={isAdmin ? '/admin' : '/dashboard'} className="navbar-brand">
                <span className="logo-icon">🗳️</span>
                <span>SecureVote</span>
            </NavLink>

            <div className="nav-links">
                {isAdmin ? (
                    <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        Admin Panel
                    </NavLink>
                ) : (
                    <>
                        <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <span className="nav-label">Elections</span>
                        </NavLink>
                    </>
                )}
                <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                    Sign Out
                </button>
            </div>
        </nav>
    )
}
