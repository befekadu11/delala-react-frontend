
import api from './api.js'

const CACHE_TTL_MS = 10 * 60 * 1000   


export async function getUserProfile(userId) {
  if (!userId) return null
  const id  = String(userId)
  const key = `ethiodelala_profile_${id}`

  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const { ts, data } = JSON.parse(raw)
      if (Date.now() - ts < CACHE_TTL_MS) return data
    }
  } catch {}

  try {
    const { data } = await api.get(`/api/accounts/users/${id}/`)
    const profile = {
      id:              data.id,
      full_name:       data.full_name || data.name || '',
      phone_number:    data.phone_number || data.phone || '',
      profile_picture: data.profile?.profile_picture || data.profile_picture || data.avatar_url || data.avatarUrl || null,
      phone_verified:  data.phone_verified ?? data.is_verified ?? false,
    }
    try {
      localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data: profile }))
      if (profile.profile_picture) {
        localStorage.setItem(`ethiodelala_avatar_${id}`, profile.profile_picture)
      }
    } catch {}
    return profile
  } catch {
    return null
  }
}


export async function getUserProfiles(userIds) {
  const unique = [...new Set((userIds || []).filter(Boolean).map(String))]
  const results = await Promise.all(unique.map(id => getUserProfile(id)))
  const map = new Map()
  unique.forEach((id, i) => { if (results[i]) map.set(id, results[i]) })
  return map
}
