import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api, { setTokens, clearTokens, getAccessToken, parseDRFError } from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  // ── Normalise a raw backend profile response into a consistent shape ─────────
  // Accepts both field name variants the backend may return:
  //   profile_picture  (USER_PROFILE model column)
  //   avatar_url       (legacy / serializer alias)
  const normaliseProfile = useCallback((data) => ({
    ...data,
    name:      data.full_name || data.name || '',
    phone:     data.phone_number || data.phone || '',
    avatarUrl: data.profile_picture || data.avatar_url || data.avatarUrl
               || localStorage.getItem('ethiodelala_avatar') || null,
  }), [])

  // ── Fetch /api/accounts/profile/ and store result in state ─────────────────
  const fetchProfile = useCallback(async () => {
    const { data } = await api.get('/api/accounts/profile/')
    const normalised = normaliseProfile(data)
    setUser(normalised)
    localStorage.setItem('ethiodelala_user', JSON.stringify(normalised))
    return normalised
  }, [normaliseProfile])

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
      if (profileData.email        !== undefined) body.email        = profileData.email
      if (profileData.phone        !== undefined) body.phone_number = profileData.phone
      if (profileData.phone_number !== undefined) body.phone_number = profileData.phone_number
      if (profileData.bio          !== undefined) body.bio          = profileData.bio
      if (profileData.address      !== undefined) body.address      = profileData.address
      if (profileData.avatarUrl !== undefined) {
        // Send under both names so the backend accepts whichever field it exposes.
        // The backend dev should expose ONE of these — see backend notes.
        body.profile_picture = profileData.avatarUrl
        body.avatar_url      = profileData.avatarUrl
      }

      const { data } = await api.patch('/api/accounts/profile/', body)

      // Re-use normaliseProfile so avatarUrl is never lost after save,
      // regardless of which field name the backend echoes back.
      // Also keep the locally cached URL as fallback if the backend doesn't
      // echo the picture URL back in the PATCH response.
      const updated = normaliseProfile({
        ...data,
        // If the backend didn't echo back the picture, fall through to the
        // value we just sent so the UI stays consistent until next fetchProfile.
        profile_picture: data.profile_picture || data.avatar_url || profileData.avatarUrl,
      })
      setUser(updated)
      localStorage.setItem('ethiodelala_user', JSON.stringify(updated))
      return updated
    } catch (err) {
      throw new Error(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }, [user, normaliseProfile])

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
