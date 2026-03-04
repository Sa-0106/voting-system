import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import OtpPage from './pages/OtpPage'
import FaceScanPage from './pages/FaceScanPage'
import FingerprintPage from './pages/FingerprintPage'
import DashboardPage from './pages/DashboardPage'
import VotePage from './pages/VotePage'
import ResultsPage from './pages/ResultsPage'
import AdminPage from './pages/AdminPage'
import AdminLoginPage from './pages/AdminLoginPage'

export default function App() {
    const { isAuthenticated, step, isAdmin } = useAuth()

    return (
        <div className="layout">
            {isAuthenticated && <Navbar />}
            <Routes>
                {/* Public auth flow */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/otp" element={<OtpPage />} />
                <Route path="/face-scan" element={<FaceScanPage />} />
                <Route path="/fingerprint" element={<FingerprintPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected voter routes (full token) */}
                <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                <Route path="/vote/:electionId" element={<ProtectedRoute><VotePage /></ProtectedRoute>} />
                <Route path="/results/:electionId" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />

                {/* Admin routes */}
                <Route path="/admin" element={<ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>} />

                {/* Default redirects */}
                <Route path="/" element={
                    isAuthenticated
                        ? (isAdmin ? <Navigate to="/admin" /> : <Navigate to="/dashboard" />)
                        : <Navigate to="/login" />
                } />
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </div>
    )
}
