/**
 * api.js — Axios instance for the Django REST Framework backend.
 *
 * Auth:    JWT SimpleJWT  →  Authorization: Bearer <access>
 * Tokens:  localStorage keys  'access'  and  'refresh'
 * Refresh: automatic 401 retry via /api/accounts/token/refresh/
 *          SimpleJWT rotates refresh tokens (ROTATE_REFRESH_TOKENS=True)
 */
import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// ── Axios instance ────────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,   // 30 s — generous enough for Render cold-starts
})

// ── Token helpers ─────────────────────────────────────────────────────────────
export const setTokens = ({ access, refresh }) => {
  localStorage.setItem('access', access)
  if (refresh) localStorage.setItem('refresh', refresh)
}

export const clearTokens = () => {
  localStorage.removeItem('access')
  localStorage.removeItem('refresh')
  localStorage.removeItem('ethiodelala_user')
  localStorage.removeItem('ethiodelala_avatar')
}

export const getAccessToken  = () => localStorage.getItem('access')
export const getRefreshToken = () => localStorage.getItem('refresh')

// ── Request interceptor — attach Bearer token ─────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken()
    if (token) config.headers['Authorization'] = `Bearer ${token}`
    return config
  },
  (err) => Promise.reject(err)
)

// ── Response interceptor — silent token refresh on 401 ───────────────────────
// The backend is hosted on Render (free tier) which cold-starts after inactivity.
// A single refresh attempt often fails with a network timeout while the server
// wakes up (~30–60 s). We retry up to MAX_REFRESH_RETRIES times with exponential
// backoff before giving up and logging the user out.
let isRefreshing   = false
let pendingQueue   = []   // { resolve, reject }[]

const MAX_REFRESH_RETRIES = 3   // total attempts
const RETRY_BASE_MS       = 1500 // 1.5 s, 3 s, 6 s

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const flushQueue = (err, token) =>
  pendingQueue.splice(0).forEach(({ resolve, reject }) =>
    err ? reject(err) : resolve(token)
  )

async function attemptTokenRefresh(attempt = 1) {
  try {
    const { data } = await axios.post(
      `${BASE_URL}/api/accounts/token/refresh/`,
      { refresh: getRefreshToken() },
      { timeout: 15000 }   // 15 s per attempt — Render can be slow
    )
    return data
  } catch (err) {
    if (attempt < MAX_REFRESH_RETRIES && getRefreshToken()) {
      await sleep(RETRY_BASE_MS * attempt)
      return attemptTokenRefresh(attempt + 1)
    }
    throw err
  }
}

api.interceptors.response.use(
  (res) => res,

  async (err) => {
    const original = err.config

    if (
      err.response?.status === 401 &&
      !original._retry &&
      getRefreshToken()
    ) {
      if (isRefreshing) {
        // Queue until the in-flight refresh completes
        return new Promise((resolve, reject) =>
          pendingQueue.push({ resolve, reject })
        ).then((token) => {
          original.headers['Authorization'] = `Bearer ${token}`
          return api(original)
        })
      }

      original._retry = true
      isRefreshing     = true

      try {
        const data = await attemptTokenRefresh()
        // SimpleJWT with ROTATE_REFRESH_TOKENS=True returns a new refresh token.
        // Always update both tokens. If refresh is absent (non-rotating config),
        // keep the existing one — never overwrite with undefined.
        setTokens({
          access:  data.access,
          refresh: data.refresh || getRefreshToken(),
        })
        api.defaults.headers.common['Authorization'] = `Bearer ${data.access}`
        original.headers['Authorization']            = `Bearer ${data.access}`
        flushQueue(null, data.access)
        return api(original)
      } catch (refreshErr) {
        flushQueue(refreshErr, null)
        clearTokens()
        window.location.href = '/login'
        return Promise.reject(refreshErr)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(err)
  }
)

// ── DRF error parser — normalise any DRF error shape to a readable string ─────
export function parseDRFError(err) {
  const status = err?.response?.status
  const data = err?.response?.data

  if (status === 404) {
    return 'The requested endpoint was not found (404). Please ensure the backend is running and up to date.'
  }
  if (status >= 500) {
    return 'Server error (500). Please check your backend logs or try again later.'
  }

  if (!data) return err?.message || 'Network error. Please try again.'

  if (typeof data === 'string') {
    if (data.trim().startsWith('<') || data.includes('<!DOCTYPE') || data.includes('<html')) {
      return `Server error (${status || 'unknown'}). Please check backend configuration.`
    }
    return data
  }
  if (data.detail)              return String(data.detail)
  if (data.error)               return String(data.error)
  if (data.message)             return String(data.message)
  if (data.non_field_errors)    return data.non_field_errors.join(' ')

  // { field: ['msg', ...], field2: [...] } — collect ALL field errors, not just the first
  if (typeof data === 'object' && !Array.isArray(data)) {
    const lines = Object.entries(data).map(([key, val]) => {
      const msg = Array.isArray(val) ? val[0] : String(val)
      return `${key}: ${msg}`
    })
    if (lines.length) return lines.join(' · ')
  }

  return 'An unexpected error occurred.'
}

export default api
