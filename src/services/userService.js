/**
 * userService.js
 *
 * Fetches public user profiles by ID.
 * Endpoint: GET /api/accounts/users/<id>/
 *
 * Results are cached in localStorage under `ethiodelala_profile_<id>`
 * so repeat visits don't require a network round-trip.
 *
 * Cache TTL: 10 minutes — stale enough to be fast, fresh enough to
 * pick up name/avatar changes within the same session.
 */
import api from './api.js'

const CACHE_TTL_MS = 10 * 60 * 1000   // 10 minutes

/**
 * Fetch a single user's public profile by numeric ID.
 * Returns { id, full_name, phone_number, profile_picture, avatar_url, ... }
 * Falls back to null if the endpoint doesn't exist or returns an error.
 */
export async function getUserProfile(userId) {
  if (!userId) return null
  const id  = String(userId)
  const key = `ethiodelala_profile_${id}`

  // 1. Try cache first
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const { ts, data } = JSON.parse(raw)
      if (Date.now() - ts < CACHE_TTL_MS) return data
    }
  } catch {}

  // 2. Fetch from backend
  try {
    const { data } = await api.get(`/api/accounts/users/${id}/`)
    // Normalise to a consistent shape regardless of backend serializer variations
    const profile = {
      id:              data.id,
      full_name:       data.full_name || data.name || '',
      phone_number:    data.phone_number || data.phone || '',
      profile_picture: data.profile?.profile_picture || data.profile_picture || data.avatar_url || data.avatarUrl || null,
      phone_verified:  data.phone_verified ?? data.is_verified ?? false,
    }
    // Cache the result
    try {
      localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data: profile }))
      // Also write the legacy avatar key so existing code that reads
      // `ethiodelala_avatar_<id>` still gets a value
      if (profile.profile_picture) {
        localStorage.setItem(`ethiodelala_avatar_${id}`, profile.profile_picture)
      }
    } catch {}
    return profile
  } catch {
    return null
  }
}

/**
 * Batch-fetch multiple user profiles in parallel.
 * Deduplicates IDs and skips nulls/undefined.
 * Returns a Map<id_string, profile_object>.
 */
export async function getUserProfiles(userIds) {
  const unique = [...new Set((userIds || []).filter(Boolean).map(String))]
  const results = await Promise.all(unique.map(id => getUserProfile(id)))
  const map = new Map()
  unique.forEach((id, i) => { if (results[i]) map.set(id, results[i]) })
  return map
}
