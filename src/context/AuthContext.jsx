import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api, { setTokens, clearTokens, getAccessToken, parseDRFError } from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  // ── Fetch /api/accounts/profile/ and store result in state ─────────────────
  const fetchProfile = useCallback(async () => {
    const { data } = await api.get('/api/accounts/profile/')
    const normalised = {
      ...data,
      name:      data.full_name || data.name || '',
      phone:     data.phone_number || data.phone || '',
      avatarUrl: data.avatar_url || data.avatarUrl || localStorage.getItem('ethiodelala_avatar') || null,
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
        localStorage.removeItem('ethiodelala_user')
        setUser(null)
      }
      setLoading(false)
    }
    restore()
  }, [fetchProfile])

  // ── login ───────────────────────────────────────────────────────────────────
  const login = useCallback(async (phoneNumber, password) => {
    setLoading(true)
    try {
      const { data } = await api.post('/api/accounts/login/', { phone_number: phoneNumber, password })
      setTokens({ access: data.access, refresh: data.refresh })
      return await fetchProfile()
    } catch (err) {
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
      await api.post('/api/accounts/register/', body)
      const { data } = await api.post('/api/accounts/login/', { phone_number: phoneNumber, password })
      setTokens({ access: data.access, refresh: data.refresh })
      return await fetchProfile()
    } catch (err) {
      throw new Error(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }, [fetchProfile])

  // ── updateProfile ───────────────────────────────────────────────────────────
  const updateProfile = useCallback(async (profileData) => {
    if (!user) throw new Error('Not authenticated.')
    setLoading(true)
    try {
      const body = {}
      if (profileData.full_name    !== undefined) body.full_name    = profileData.full_name
      if (profileData.name         !== undefined) body.full_name    = profileData.name
      // Only send email if it's a non-empty string — empty string causes a
      // unique constraint violation on the backend (accounts_user_email_key)
      if (profileData.email        !== undefined && String(profileData.email).trim() !== '') {
        body.email = profileData.email
      }
      if (profileData.phone        !== undefined) body.phone_number = profileData.phone
      if (profileData.phone_number !== undefined) body.phone_number = profileData.phone_number
      if (profileData.avatarUrl    !== undefined) body.avatar_url   = profileData.avatarUrl
      if (profileData.avatar_url   !== undefined) body.avatar_url   = profileData.avatar_url

      const { data } = await api.patch('/api/accounts/profile/', body)
      const updated = {
        ...data,
        name:      data.full_name || data.name || profileData.name || '',
        phone:     data.phone_number || data.phone || profileData.phone || '',
        avatarUrl: data.avatar_url || data.avatarUrl || profileData.avatarUrl || localStorage.getItem('ethiodelala_avatar') || null,
      }
      setUser(updated)
      localStorage.setItem('ethiodelala_user', JSON.stringify(updated))
      if (updated.avatarUrl) {
        localStorage.setItem('ethiodelala_avatar', updated.avatarUrl)
      }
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
    localStorage.removeItem('ethiodelala_user')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      loading,
      login,
      register,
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
