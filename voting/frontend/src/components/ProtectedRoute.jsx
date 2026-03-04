import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, adminOnly = false }) {
    const { isAuthenticated, isAdmin, step } = useAuth()

    if (!isAuthenticated) {
        // Redirect mid-flow users back to the correct step
        if (step === 'face') return <Navigate to="/face-scan" replace />
        if (step === 'fingerprint') return <Navigate to="/fingerprint" replace />
        return <Navigate to="/login" replace />
    }
    if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />
    return children
}
