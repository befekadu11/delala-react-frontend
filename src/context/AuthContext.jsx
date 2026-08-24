import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api, { setTokens, clearTokens, getAccessToken, parseDRFError } from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  // ── Fetch /api/accounts/profile/ and store result in state ─────────────────
  const fetchProfile = useCallback(async () => {
    const { data } = await api.get('/api/accounts/profile/')
    const avatar = data.profile_picture || data.profile?.profile_picture || data.avatar_url || data.avatarUrl || null
    const normalised = {
      ...data,
      name:            data.full_name || data.name || '',
      phone:           data.phone_number || data.phone || '',
      avatarUrl:       avatar,
      profile_picture: avatar,
      address:         data.address || data.profile?.address || '',
    }
    setUser(normalised)
    localStorage.setItem('ethiodelala_user', JSON.stringify(normalised))
    return normalised
  }, [])

  // ── Restore session on mount ────────────────────────────────────────────────
  useEffect(() => {
    const restore = async () => {
      const cached = localStorage.getItem('ethiodelala_user')
      if (cached && getAccessToken()) {
        try { setUser(JSON.parse(cached)) } catch {}
      }

      if (!getAccessToken()) { setLoading(false); return }

      let lastErr
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await fetchProfile()
          setLoading(false)
          return
        } catch (err) {
          lastErr = err
          if (err?.response?.status === 401) break
          if (attempt < 3) await new Promise(r => setTimeout(r, 2000 * attempt))
        }
      }

      if (lastErr?.response?.status === 401) {
        clearTokens()
        setUser(null)
      }
      setLoading(false)
    }
    restore()
  }, [fetchProfile])

  // ── login ───────────────────────────────────────────────────────────────────
  const login = useCallback(async (phoneNumber, password) => {
    // Clear any previous session state so no old user profile data lingers
    clearTokens()
    setUser(null)
    setLoading(true)
    try {
      const { data } = await api.post('/api/accounts/login/', { phone_number: phoneNumber, password })
      setTokens({ access: data.access, refresh: data.refresh })
      return await fetchProfile()
    } catch (err) {
      clearTokens()
      throw new Error(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }, [fetchProfile])

  // ── register ────────────────────────────────────────────────────────────────
  const register = useCallback(async (fullName, email, phoneNumber, password) => {
    setLoading(true)
    try {
      const body = { full_name: fullName, phone_number: phoneNumber, password }
      if (email && email.trim()) body.email = email.trim()
      const { data } = await api.post('/api/accounts/register/', body)
      return data
    } catch (err) {
      throw new Error(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  // ── verifyOtp ───────────────────────────────────────────────────────────────
  const verifyOtp = useCallback(async (phoneNumber, code) => {
    setLoading(true)
    try {
      const { data } = await api.post('/api/accounts/verify-otp/', {
        phone_number: phoneNumber,
        code: String(code).trim(),
      })
      return data
    } catch (err) {
      throw new Error(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  // ── sendOtp / resendOtp ─────────────────────────────────────────────────────
  const sendOtp = useCallback(async (phoneNumber) => {
    setLoading(true)
    try {
      const { data } = await api.post('/api/accounts/send-otp/', {
        phone_number: phoneNumber,
      })
      return data
    } catch (err) {
      throw new Error(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  // ── updateProfile ───────────────────────────────────────────────────────────
  const updateProfile = useCallback(async (profileData) => {
    if (!user) throw new Error('Not authenticated.')
    setLoading(true)
    try {
      const body = {}
      if (profileData.full_name       !== undefined) body.full_name       = profileData.full_name
      if (profileData.name            !== undefined) body.full_name       = profileData.name
      if (profileData.email           !== undefined && String(profileData.email).trim() !== '') {
        body.email = profileData.email
      }
      if (profileData.phone           !== undefined) body.phone_number    = profileData.phone
      if (profileData.phone_number    !== undefined) body.phone_number    = profileData.phone_number
      if (profileData.avatarUrl       !== undefined) {
        body.avatar_url      = profileData.avatarUrl
        body.profile_picture = profileData.avatarUrl
      }
      if (profileData.avatar_url      !== undefined) {
        body.avatar_url      = profileData.avatar_url
        body.profile_picture = profileData.avatar_url
      }
      if (profileData.profile_picture !== undefined) {
        body.profile_picture = profileData.profile_picture
        body.avatar_url      = profileData.profile_picture
      }
      if (profileData.address         !== undefined) body.address         = profileData.address

      const { data } = await api.patch('/api/accounts/profile/', body)
      const avatar = data.profile_picture || data.profile?.profile_picture || data.avatar_url || data.avatarUrl || profileData.profile_picture || profileData.avatarUrl || null
      const updated = {
        ...data,
        name:            data.full_name || data.name || profileData.name || profileData.full_name || user.name || '',
        phone:           data.phone_number || data.phone || profileData.phone || profileData.phone_number || user.phone || '',
        avatarUrl:       avatar,
        profile_picture: avatar,
        address:         data.address || data.profile?.address || profileData.address || user.address || '',
      }
      setUser(updated)
      localStorage.setItem('ethiodelala_user', JSON.stringify(updated))
      return updated
    } catch (err) {
      throw new Error(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }, [user])

  // ── submitVerification ──────────────────────────────────────────────────────
  // TODO: No backend endpoint exists yet for identity verification.
  const submitVerification = useCallback(async ({ idFile, faceFile } = {}) => {
    if (!user) throw new Error('Not authenticated.')
    await new Promise(r => setTimeout(r, 1000))
    const updated = { ...user, idVerified: true, phone_verified: true }
    setUser(updated)
    return updated
  }, [user])

  // ── logout ──────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    clearTokens()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      loading,
      login,
      register,
      verifyOtp,
      sendOtp,
      updateProfile,
      submitVerification,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
