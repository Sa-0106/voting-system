import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    // token encodes the current auth step: step1 / step2 / full / admin
    const [token, setToken] = useState(() => localStorage.getItem('token'))
    const [step, setStep] = useState('idle') // idle|otp|face|fingerprint|done|admin
    const [voterInfo, setVoterInfo] = useState(null)
    const [isAdmin, setIsAdmin] = useState(false)

    // Decode step from token on mount / token change
    useEffect(() => {
        if (!token) { setStep('idle'); return }
        try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            if (payload.adminId) { setStep('admin'); setIsAdmin(true); return }
            setIsAdmin(false)
            if (payload.step === 'step1') setStep('face')
            else if (payload.step === 'step2') setStep('fingerprint')
            else if (payload.step === 'full') setStep('done')
        } catch { logout() }
    }, [token])

    const saveToken = useCallback((t) => {
        localStorage.setItem('token', t)
        setToken(t)
    }, [])

    const logout = useCallback(() => {
        localStorage.removeItem('token')
        setToken(null)
        setVoterInfo(null)
        setIsAdmin(false)
        setStep('idle')
    }, [])

    const isAuthenticated = step === 'done' || step === 'admin'

    return (
        <AuthContext.Provider value={{
            token, step, voterInfo, isAdmin,
            isAuthenticated,
            saveToken, setVoterInfo, logout,
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
    return ctx
}
