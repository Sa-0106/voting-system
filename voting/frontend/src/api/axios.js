import axios from 'axios'

const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
})

// Attach JWT from localStorage on every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// Auto-logout on 401
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem('token')
            window.location.href = '/login'
        }
        return Promise.reject(err)
    }
)

export default api

/* ── Auth APIs ─────────────────────────────────────────── */
export const authAPI = {
    sendOTP: (phone) => api.post('/auth/send-otp', { phone }),
    verifyOTP: (phone, otp) => api.post('/auth/verify-otp', { phone, otp }),
    verifyFace: (formData) => api.post('/auth/verify-face', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    webAuthnOptions: () => api.post('/auth/webauthn/register-options'),
    verifyFingerprint: (credentialId) => api.post('/auth/webauthn/verify-fingerprint', { credentialId }),
    adminLogin: (username, password) => api.post('/auth/admin/login', { username, password }),
}

/* ── Election APIs ─────────────────────────────────────── */
export const electionAPI = {
    list: (status) => api.get('/election', { params: { status } }),
    getOne: (id) => api.get(`/election/${id}`),
    create: (data) => api.post('/election', data),
    update: (id, d) => api.put(`/election/${id}`, d),
    remove: (id) => api.delete(`/election/${id}`),
    addCandidate: (id, d) => api.post(`/election/${id}/candidate`, d),
    removeCandidate: (id) => api.delete(`/election/candidate/${id}`),
}

/* ── Vote APIs ─────────────────────────────────────────── */
export const voteAPI = {
    castVote: (electionId, candidateId) => api.post('/vote/cast', { electionId, candidateId }),
    getResults: (electionId) => api.get(`/vote/results/${electionId}`),
    myHistory: () => api.get('/vote/my-history'),
}

/* ── Voter APIs ────────────────────────────────────────── */
export const voterAPI = {
    profile: () => api.get('/voter/profile'),
    eligibility: (elId) => api.get(`/voter/eligibility/${elId}`),
    register: (data) => api.post('/voter/register', data),
    listVoters: () => api.get('/voter'),
    enrollFace: (id, form) => api.post(`/voter/${id}/enroll-face`, form, { headers: { 'Content-Type': 'multipart/form-data' } }),
    enrollFingerprint: (data) => api.post('/voter/enroll-fingerprint', data),
}
