import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Check, ArrowLeft, Save } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { uploadToImgBB } from '../utils/imageUpload.js'

const inp = {
  display: 'block', width: '100%', padding: '11px 14px',
  fontSize: 14, lineHeight: '1.5', color: '#111827',
  background: '#fff', border: '1.5px solid #D1D5DB',
  borderRadius: 10, outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s, box-shadow 0.15s',
}
const focus = (e) => { e.target.style.borderColor = '#01579B'; e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' }
const blur  = (e) => { e.target.style.borderColor = '#D1D5DB'; e.target.style.boxShadow = 'none' }

function Field({ label, required, children }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
        {label}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}
      </label>
      {children}
    </div>
  )
}

export default function EditProfile() {
  const { user, updateProfile, loading } = useAuth()
  const navigate  = useNavigate()
  const avatarRef = useRef(null)

  const [name,       setName]          = useState(user?.name       || user?.full_name || '')
  const [email,      setEmail]          = useState(user?.email      || '')
  const [phone,      setPhone]          = useState(user?.phone      || user?.phone_number || '')
  const [bio,        setBio]            = useState(user?.bio        || '')
  const [address,    setAddress]        = useState(user?.address    || '')
  // Prefer the avatarUrl already in context (which normaliseProfile already resolved)
  const [avatarPrev, setAvatarPrev]     = useState(user?.avatarUrl || localStorage.getItem('ethiodelala_avatar') || null)
  const [avatarFile, setAvatarFile]     = useState(null)   // pending File to upload on save
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [saved,      setSaved]          = useState(false)
  const [error,      setError]          = useState('')

  // Show a local preview immediately on file pick, defer actual upload to save time
  const handleAvatar = (e) => {
    const file = e.target.files[0]
    if (!file) return
    // Validate — only images
    if (!file.type.startsWith('image/')) {
      setError('Avatar must be an image file (JPG, PNG, WebP, etc.).')
      return
    }
    setError('')
    setAvatarFile(file)
    // Local blob URL just for the preview — not sent to backend
    setAvatarPrev(URL.createObjectURL(file))
    // Reset input so picking the same file again still fires onChange
    e.target.value = ''
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    if (!name.trim())  { setError('Full name is required.');    return }
    if (!phone.trim()) { setError('Phone number is required.'); return }
    try {
      // Start from the already-normalised URL in context (which already tried
      // profile_picture → avatar_url → localStorage).  Only replace it if
      // the user picked a brand-new file this session.
      let hostedAvatarUrl = user?.avatarUrl || localStorage.getItem('ethiodelala_avatar') || null

      // If the user picked a new avatar file, upload it to ImgBB first
      if (avatarFile) {
        setAvatarUploading(true)
        hostedAvatarUrl = await uploadToImgBB(avatarFile, `avatar-${Date.now()}`)
        setAvatarUploading(false)
        // Update the preview to the now-permanent URL
        setAvatarPrev(hostedAvatarUrl)
        setAvatarFile(null)
        // Persist locally so it survives a reload even if the backend ignores the field
        localStorage.setItem('ethiodelala_avatar', hostedAvatarUrl)
      }

      await updateProfile({
        name:      name.trim(),
        full_name: name.trim(),
        email:     email.trim(),
        phone:     phone.trim(),
        bio:       bio.trim(),
        address:   address.trim(),
        avatarUrl: hostedAvatarUrl,
      })
      setSaved(true)
      setTimeout(() => navigate('/profile'), 1200)
    } catch (err) {
      setAvatarUploading(false)
      setError(err.message || 'Could not save profile.')
    }
  }

  const isBusy = loading || avatarUploading || saved

  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f3faff_0%,#ffffff_220px)]">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-8 sm:px-6 lg:py-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900 mb-8">Edit profile</h1>

        {/* Avatar */}
        <div className="mb-8 flex flex-col items-center">
          <div className="relative mb-4">
            <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-sky-100 bg-gradient-to-br from-[#01579B] to-[#29B6F6] flex items-center justify-center text-3xl font-black text-white shadow-lg shadow-sky-500/20">
              {avatarPrev
                ? <img src={avatarPrev} alt="avatar" className="h-full w-full object-cover" />
                : <span>{name?.[0]?.toUpperCase() ?? 'U'}</span>
              }
            </div>
            <button type="button" onClick={() => avatarRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-3 border-white bg-[#01579B] shadow-lg hover:bg-[#013d6e] transition"
              aria-label="Change photo">
              <Camera size={16} className="text-white" />
            </button>
            <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
          </div>
          <p className="text-xs text-slate-500">Click the camera to upload a photo</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {saved && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <Check size={16} /> Profile saved! Redirecting…
          </div>
        )}

        <form onSubmit={handleSave} noValidate className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_20px_60px_-28px_rgba(1,87,155,0.18)]">
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Full name <span className="text-red-500">*</span>
            </label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" 
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20" />
          </div>
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Phone number <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center">
              <span className="flex items-center gap-1.5 bg-slate-100 px-3 py-3 text-sm font-medium text-slate-600 rounded-l-xl border border-r-0 border-slate-200">
                🇪🇹 +251
              </span>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="91 234 5678" 
                className="flex-1 rounded-r-xl border border-slate-200 bg-white px-4 py-3 text-sm transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20" />
            </div>
          </div>
          <div className="mb-6">
            <label className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" 
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20" />
          </div>
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-slate-700">Address</label>
            <input type="text" value={address} onChange={e => setAddress(e.target.value)} placeholder="Your address"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20" />
          </div>
          <div className="mb-6">
            <label className="mb-2 block text-sm font-semibold text-slate-700">Bio</label>
            <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="A short description about yourself…" rows={3}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20 resize-none" />
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={() => navigate('/profile')}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={isBusy}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] disabled:cursor-not-allowed disabled:opacity-70">
              {saved
                ? <>✓ Saved!</>
                : avatarUploading
                  ? <><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Uploading…</>
                  : loading
                    ? <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    : <>Save changes</>
              }
            </button>
          </div>
        </form>
      </main>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
