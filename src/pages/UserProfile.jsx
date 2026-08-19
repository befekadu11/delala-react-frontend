/**
 * UserProfile.jsx
 *
 * Business rules implemented:
 *  - Rule 5/6: property verification status (pending/verified/rejected) is read
 *    from GET /api/properties/verifications/ and displayed per property.
 *  - Rule 6: "Create listing" is only offered for 'verified' properties.
 *    pending and rejected properties show their status with guidance, no list button.
 *  - Rule 10: user's properties are shown with their real verification state.
 *  - Rule 11: unverified properties are never presented as publicly listed.
 *  - Rule 14: full lifecycle displayed — pending → verified → listed, or rejected.
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  UserCog, LogOut, Plus, Heart, ShieldCheck,
  Upload, X, CheckCircle, AlertCircle, Pencil, Eye,
  Clock, XCircle, MessageSquare, Bed, Bath, Ruler,
  Home, BadgeCheck, ArrowRight, Building2,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import PropertyCard from '../components/PropertyCard.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import {
  getMyProperties, getListings, getFavorites, getVerifications, getPropertyImages,
  getPropertyTypes, getLocations,
} from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { formatPrice } from '../data/properties.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus.js'
// Rule 5: pending | verified | rejected
const VSTATUS = {
  pending:  { label: 'Pending review',  bg: '#FEF9C3', color: '#854D0E', icon: Clock,       desc: 'Our team is reviewing your property and documents. This usually takes 1–2 business days.' },
  verified: { label: 'Verified',        bg: '#DCFCE7', color: '#166534', icon: CheckCircle, desc: 'Your property has been verified. You can now create a listing.' },
  rejected: { label: 'Rejected',        bg: '#FEE2E2', color: '#991B1B', icon: XCircle,     desc: 'Your property was rejected. See the remarks below, correct the issue, and re-submit.' },
}

// Backend listing status choices (PropertyListing.Status)
const LISTING_STATUS = {
  active:                      { label: 'Live',                  bg: '#DCFCE7', color: '#166534' },
  published:                   { label: 'Live',                  bg: '#DCFCE7', color: '#166534' },
  draft:                       { label: 'Draft',                 bg: '#FEF9C3', color: '#854D0E' },
  pending_payment:             { label: 'Awaiting payment',      bg: '#FEF9C3', color: '#854D0E' },
  pending_payment_verification:{ label: 'Payment under review',  bg: '#DBEAFE', color: '#1E40AF' },
  unpublished:                 { label: 'Unpublished',           bg: '#F3F4F6', color: '#6B7280' },
  rejected:                    { label: 'Rejected',              bg: '#FEE2E2', color: '#991B1B' },
}

// ── MIME types for identity verification uploads ───────────────────────────────
const ALLOWED_ID_TYPES   = ['image/jpeg', 'image/png', 'application/pdf']
const ALLOWED_FACE_TYPES = ['image/jpeg', 'image/png']
const MIME_LABEL = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'application/pdf': 'PDF' }
function formatAllowed(types) { return types.map(t => MIME_LABEL[t] || t).join(', ') }

function DocUpload({ label, hint, value, onChange, allowedTypes, icon }) {
  const ref = useRef(null)
  const [typeError, setTypeError] = useState('')
  const validate = (file) => {
    if (!file) { onChange(null); setTypeError(''); return }
    if (!allowedTypes.includes(file.type)) {
      setTypeError(`Invalid file type. Only ${formatAllowed(allowedTypes)} accepted.`)
      onChange(null); return
    }
    setTypeError(''); onChange(file)
  }
  return (
    <div style={{ marginBottom: 20 }}>
      <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>{label}</p>
      <div onClick={() => ref.current?.click()}
        onDrop={e => { e.preventDefault(); validate(e.dataTransfer.files[0]) }}
        onDragOver={e => e.preventDefault()}
        style={{ border: `2px dashed ${typeError ? '#FCA5A5' : value ? '#22C55E' : '#B3D9F5'}`, borderRadius: 14, padding: '24px 16px', textAlign: 'center', cursor: 'pointer', background: typeError ? '#FFF5F5' : value ? '#F0FDF4' : '#F0F8FF' }}
        onMouseEnter={e => { if (!typeError) e.currentTarget.style.borderColor = '#01579B' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = typeError ? '#FCA5A5' : value ? '#22C55E' : '#B3D9F5' }}>
        {value ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            {(value.type === 'image/jpeg' || value.type === 'image/png') && (
              <img src={URL.createObjectURL(value)} alt="Preview" style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 10, border: '2px solid #BBF7D0' }} />
            )}
            {value.type === 'application/pdf' && (
              <div style={{ width: 52, height: 52, background: '#FEF2F2', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 22 }}>📄</span>
              </div>
            )}
            <span style={{ fontSize: 12, color: '#166534', fontWeight: 600 }}>✓ {value.name}</span>
            <button type="button" onClick={ev => { ev.stopPropagation(); onChange(null); setTypeError('') }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
              <X size={12} /> Remove
            </button>
          </div>
        ) : (
          <>
            <div style={{ color: '#B3D9F5', marginBottom: 8 }}>{icon || <Upload size={28} style={{ margin: '0 auto' }} />}</div>
            <p style={{ fontSize: 13, color: '#546E7A', marginBottom: 4 }}>{hint || 'Click or drag to upload'}</p>
            <p style={{ fontSize: 11, color: '#9CA3AF' }}>Accepted: {formatAllowed(allowedTypes)}</p>
          </>
        )}
        <input ref={ref} type="file" accept={allowedTypes.join(',')} style={{ display: 'none' }} onChange={e => validate(e.target.files[0])} />
      </div>
      {typeError && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 6 }}>⚠ {typeError}</p>}
    </div>
  )
}

// ── Image resolution helper ────────────────────────────────────────────────────
// The backend may return the primary image in different shapes depending on the
// serializer depth. Try every known variant before giving up.
function resolveImg(obj) {
  if (!obj) return ''
  // Nested primary_image object
  if (obj.primary_image?.image_url) return obj.primary_image.image_url
  if (obj.primary_image?.url)       return obj.primary_image.url
  // Inline images array
  if (Array.isArray(obj.images) && obj.images.length > 0) {
    const primary = obj.images.find(i => i.is_primary) || obj.images[0]
    return primary?.image_url || primary?.url || ''
  }
  // Flat field
  if (obj.image_url) return obj.image_url
  if (obj.img)       return obj.img
  return ''
}

// ── Normalise helpers ─────────────────────────────────────────────────────────
// property_type and location come back from GET /api/properties/properties/
// as bare foreign-key IDs (numbers), not expanded objects — so a naive
// `.name` lookup silently falls through to the raw ID. typeMap/locMap
// resolve those IDs to their real name using the /property-types/ and
// /locations/ endpoints (fetched once, alongside everything else).
function normaliseProperty(p, listings, verifications, images, typeMap = {}, locMap = {}) {
  const loc    = p.location || {}
  const linked = listings.find(l =>
    String(l.property?.id ?? l.property) === String(p.id)
  )
  const verif  = verifications.find(v =>
    String(v.property) === String(p.id) || String(v.property?.id) === String(p.id)
  )
  // Images live entirely on the separate /api/properties/images/ endpoint —
  // the properties list response never nests them. Match by property id,
  // prefer the one marked is_primary, else fall back to the first found.
  const myImages = (images || []).filter(img =>
    String(img.property) === String(p.id) || String(img.property?.id) === String(p.id)
  )
  const primaryImg = myImages.find(img => img.is_primary) || myImages[0]
  return {
    ...p,
    img:            primaryImg?.image_url || resolveImg(p),
    loc:            loc.neighborhood || loc.sub_city || locMap[p.location] || '',
    type:           p.property_type?.name || typeMap[p.property_type] || p.property_type || '',
    beds:           p.bedrooms  ?? 0,
    baths:          p.bathrooms ?? 0,
    area:           p.area_sqm  ?? 0,
    price:          linked?.price        || 0,
    listing_type:   linked?.listing_type || 'sale',
    listing_id:     linked?.id           || null,
    listing_status: linked?.status       || null,
    verif_status:   verif?.status   || 'pending',
    verif_remarks:  verif?.remarks  || '',
    verif_id:       verif?.id       || null,
  }
}

function normaliseListing(l, typeMap = {}, locMap = {}) {
  const prop = (typeof l.property === 'object' && l.property) ? l.property : {}
  const loc  = (typeof prop.location === 'object' && prop.location) ? prop.location : {}
  return {
    ...l,
    img:     resolveImg(l) || resolveImg(prop),
    listing: l.listing_type || '',
    type:    prop.property_type?.name || typeMap[prop.property_type?.id ?? prop.property_type] || prop.property_type || '',
    loc:     loc.neighborhood || loc.sub_city || locMap[prop.location?.id ?? prop.location] || '',
    beds:    prop.bedrooms  ?? 0,
    baths:   prop.bathrooms ?? 0,
    area:    prop.area_sqm  ?? 0,
    status:  l.status || 'draft',
    price:   l.price || 0,
  }
}

const TABS = [
  { id: 'properties', label: 'My Properties' },
  { id: 'favorites',  label: 'Favorites'     },
  { id: 'verify',     label: 'Verification'  },
]

export default function UserProfile() {
  const { user, logout, submitVerification } = useAuth()
  const navigate  = useNavigate()
  const routeLoc  = useLocation()

  const [showSubmitBanner, setShowSubmitBanner] = useState(false)
  const [showEditBanner,   setShowEditBanner]   = useState(false)

  useEffect(() => {
    if (routeLoc.state?.submittedListing) {
      setShowSubmitBanner(true)
      const t = setTimeout(() => setShowSubmitBanner(false), 8000)
      return () => clearTimeout(t)
    }
    if (routeLoc.state?.editedProperty) {
      setShowEditBanner(true)
      const t = setTimeout(() => setShowEditBanner(false), 5000)
      return () => clearTimeout(t)
    }
  }, [routeLoc.state])

  const [tab,           setTab]          = useState('properties')
  const [myProps,       setMyProps]      = useState([])
  const [favorites,     setFavorites]    = useState([])
  const [allListings,   setAllListings]  = useState([])
  const [propsLoading,  setPropsLoading] = useState(true)
  const [favsLoading,   setFavsLoading]  = useState(true)
  const [propsError,    setPropsError]   = useState('')
  const [favsError,     setFavsError]    = useState('')
  const [typeMap,       setTypeMap]      = useState({})
  const [locMap,        setLocMap]       = useState({})

  const [idFile,         setIdFile]        = useState(null)
  const [faceFile,       setFaceFile]      = useState(null)
  const [verifyLoading,  setVerifyLoading] = useState(false)
  const [verifyDone,     setVerifyDone]    = useState(!!user?.idVerified)
  const [verifyError,    setVerifyError]   = useState('')

  // Fetch: own properties + all listings + verifications + images + the
  // property-type/location reference lists (needed to resolve the bare
  // FK IDs the properties endpoint returns into readable names)
  const fetchProps = useCallback(() => {
    if (!user) return
    setPropsLoading(true)
    setPropsError('')
    Promise.all([
      getMyProperties(), getListings(), getVerifications(), getPropertyImages(),
      getPropertyTypes(), getLocations(),
    ])
      .then(([props, listings, verifs, images, types, locs]) => {
        const mine = (Array.isArray(props) ? props : [])
          .filter(p => String(p.owner) === String(user.id))
        const lArr = Array.isArray(listings) ? listings : []
        const vArr = Array.isArray(verifs)   ? verifs   : []
        const iArr = Array.isArray(images)   ? images   : []
        const tMap = Object.fromEntries((Array.isArray(types) ? types : []).map(t => [t.id, t.name]))
        const lMap = Object.fromEntries((Array.isArray(locs)  ? locs  : []).map(l => [l.id, l.neighborhood || l.sub_city || '']))
        setTypeMap(tMap)
        setLocMap(lMap)
        setMyProps(mine.map(p => normaliseProperty(p, lArr, vArr, iArr, tMap, lMap)))
        setAllListings(lArr)
      })
      .catch(err => setPropsError(parseDRFError(err) || 'Failed to load properties.'))
      .finally(() => setPropsLoading(false))
  }, [user])

  const fetchFavs = useCallback(() => {
    if (!user) return
    setFavsLoading(true)
    setFavsError('')
    getFavorites()
      .then(data => setFavorites(Array.isArray(data) ? data : []))
      .catch(err => setFavsError(parseDRFError(err) || 'Failed to load saved properties.'))
      .finally(() => setFavsLoading(false))
  }, [user])

  useEffect(() => { fetchProps() }, [fetchProps])
  useEffect(() => { fetchFavs()  }, [fetchFavs])

  // Silently re-fetch when the user tabs back or the window regains focus
  useRefetchOnFocus(fetchProps)
  useRefetchOnFocus(fetchFavs)

  const handleLogout = () => { logout(); navigate('/') }

  const handleVerify = async () => {
    if (!idFile)   { setVerifyError('Please upload your ID document.'); return }
    if (!faceFile) { setVerifyError('Please upload a face photo.');     return }
    setVerifyError('')
    setVerifyLoading(true)
    try {
      await submitVerification({ idFile, faceFile })
      setVerifyDone(true)
    } catch (err) {
      setVerifyError(err.message)
    } finally {
      setVerifyLoading(false)
    }
  }

  const isAccountVerified = verifyDone || user?.idVerified || user?.phone_verified

  // Build a lookup map: listingId (string) → favorite record id
  // Embedded as _favId on each favListing so PropertyCard can call removeFavorite correctly.
  const favListings = favorites
    .map(fav => {
      const lid = String(fav.property_listing?.id ?? fav.property_listing)
      const l   = allListings.find(l => String(l.id) === lid)
      return l ? { ...normaliseListing(l, typeMap, locMap), _favId: fav.id } : null
    })
    .filter(Boolean)

  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f3faff_0%,#ffffff_220px)]">
      <Navbar />

      {showSubmitBanner && (
        <div className="border-b border-sky-100 bg-sky-50">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <CheckCircle size={20} className="shrink-0 text-sky-700" />
              <div>
                <p className="text-sm font-semibold text-sky-800">Listing submitted successfully</p>
                <p className="mt-0.5 text-xs text-sky-700/80">Your listing is under review and will become publicly visible once approved.</p>
              </div>
            </div>
            <button onClick={() => setShowSubmitBanner(false)} className="shrink-0 text-sky-500 hover:text-sky-700" aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {showEditBanner && (
        <div className="border-b border-green-100 bg-green-50">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <CheckCircle size={20} className="shrink-0 text-green-700" />
              <p className="text-sm font-semibold text-green-800">Property updated successfully</p>
            </div>
            <button onClick={() => setShowEditBanner(false)} className="shrink-0 text-green-500 hover:text-green-700" aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-8 rounded-[28px] border border-sky-100 bg-white p-5 shadow-[0_20px_60px_-28px_rgba(19,78,130,0.18)] sm:p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#01579B] to-[#29B6F6] text-3xl font-black text-white shadow-lg shadow-sky-500/20">
                {(user?.avatarUrl || localStorage.getItem('ethiodelala_avatar'))
                  ? <img src={user?.avatarUrl || localStorage.getItem('ethiodelala_avatar')} alt="avatar" className="h-full w-full object-cover" />
                  : (user?.name || user?.full_name || 'U')[0]?.toUpperCase()}
              </div>
              {isAccountVerified && (
                <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-emerald-500">
                  <CheckCircle size={14} className="text-white" />
                </div>
              )}
            </div>

            <div className="flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{user?.name || user?.full_name || 'Your Name'}</h1>
                {isAccountVerified && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                    <ShieldCheck size={12} /> Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600">{user?.email}</p>
              <p className="text-sm text-slate-600">{user?.phone || user?.phone_number}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/edit-profile" className="inline-flex items-center gap-2 rounded-full bg-[#01579B] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:bg-[#013d6e]">
                  <UserCog size={13} /> Edit profile
                </Link>
                <Link to="/add-property" className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-600">
                  <Plus size={13} /> Add property
                </Link>
                <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100">
                  <LogOut size={13} /> Log out
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 sm:justify-end">
              {[
                { label: 'Properties', value: myProps.length, icon: Building2 },
                { label: 'Verified', value: myProps.filter(p => p.verif_status === 'verified').length, icon: BadgeCheck },
                { label: 'Live', value: myProps.filter(p => p.listing_status === 'published' || p.listing_status === 'active').length, icon: Home },
              ].map(s => {
                const Icon = s.icon
                return (
                  <div key={s.label} className="min-w-[90px] rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-center">
                    <div className="mb-1 flex items-center justify-center text-sky-700"><Icon size={15} /></div>
                    <div className="text-xl font-black text-[#01579B]">{s.value}</div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{s.label}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="mb-8 flex gap-1 overflow-x-auto border-b border-slate-200 pb-1 no-scrollbar">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`whitespace-nowrap border-b-2 px-5 py-3 text-sm font-semibold transition ${tab === t.id ? 'border-[#01579B] text-[#01579B]' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t.label}
              {t.id === 'verify' && !isAccountVerified && <span className="ml-2 inline-flex h-2 w-2 rounded-full bg-sky-500" />}
            </button>
          ))}
        </div>

        {/* ── My Properties tab ── */}
        {tab === 'properties' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-ethio-ink">My properties</h2>
              <Link to="/add-property" className="inline-flex items-center gap-1.5 px-4 py-2 bg-ethio-primary text-white text-xs font-semibold rounded-full hover:bg-ethio-primary-dark transition">
                <Plus size={13} /> Add new
              </Link>
            </div>

            {propsLoading ? (
              <div className="flex justify-center py-12">
                <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
              </div>
            ) : propsError ? (
              <div className="text-center py-12">
                <p className="text-sm text-red-600 mb-3">{propsError}</p>
                <button onClick={fetchProps} className="px-4 py-2 bg-ethio-primary text-white text-xs font-semibold rounded-full">Retry</button>
              </div>
            ) : myProps.length === 0 ? (
              <EmptyState icon={<Plus size={36} />} text="No properties yet.">
                <Link to="/add-property" className="mt-4 inline-flex items-center gap-1.5 px-5 py-2 bg-ethio-primary text-white text-sm font-semibold rounded-full">
                  <Plus size={14} /> Add your first property
                </Link>
              </EmptyState>
            ) : (
              <div className="space-y-4">
                {myProps.map(p => {
                  const vs   = VSTATUS[p.verif_status] || VSTATUS.pending
                  const VIcon = vs.icon
                  const ls   = p.listing_status ? (LISTING_STATUS[p.listing_status] || LISTING_STATUS.draft) : null

                  return (
                    <div key={p.id} className="premium-panel border rounded-2xl overflow-hidden">
                      <div className="flex items-start gap-4 p-4">
                        <div className="w-24 h-16 rounded-xl overflow-hidden bg-ethio-tint shrink-0">
                          {p.img ? <img src={p.img} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-ethio-tint" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <p className="text-sm font-bold text-ethio-ink leading-snug">{propertyLabel(p)}</p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {/* Verification badge */}
                              <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700, background:vs.bg, color:vs.color, whiteSpace:'nowrap' }}>
                                <VIcon size={11} /> {vs.label}
                              </span>
                              {/* Listing status badge */}
                              {ls && (
                                <span style={{ padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700, background:ls.bg, color:ls.color, whiteSpace:'nowrap' }}>
                                  {ls.label}
                                </span>
                              )}
                            </div>
                          </div>
                          <div style={{ display:'flex', alignItems:'center', gap:12, fontSize:12, color:'#6B7280', marginTop:2 }}>
                            <span style={{ display:'inline-flex', alignItems:'center', gap:4 }}><Bed size={13}/> {p.beds}</span>
                            <span style={{ display:'inline-flex', alignItems:'center', gap:4 }}><Bath size={13}/> {p.baths}</span>
                            <span style={{ display:'inline-flex', alignItems:'center', gap:4 }}><Ruler size={13}/> {p.area} m²</span>
                          </div>
                          {p.price > 0 && (
                            <p className="text-sm font-bold text-ethio-primary">{formatPrice(Number(p.price), p.listing_type)}</p>
                          )}
                          {p.description && (
                            <p style={{ fontSize: 12, color: '#4B5563', marginTop: 4, lineHeight: 1.5 }}>
                              {p.description.length > 140 ? `${p.description.slice(0, 140)}…` : p.description}
                            </p>
                          )}
                          {/* Verification guidance */}
                          <p style={{ fontSize: 11, color: '#6B7280', marginTop: 4, lineHeight: 1.5 }}>{vs.desc}</p>
                          {p.verif_status === 'rejected' && p.verif_remarks && (
                            <p style={{ fontSize: 11, color: '#991B1B', marginTop: 4, padding: '6px 10px', background: '#FEF2F2', borderRadius: 6 }}>
                              <strong>Remarks:</strong> {p.verif_remarks}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 px-4 py-3 border-t border-ethio-border bg-ethio-tint/30">
                        <Link to={`/add-property?edit=${p.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-ethio-border rounded-lg text-ethio-muted hover:text-ethio-primary hover:border-ethio-primary transition">
                          <Pencil size={13} /> Edit
                        </Link>
                        {/* Rule 6: only offer listing for verified properties */}
                        {p.verif_status === 'verified' && !p.listing_id && (
                          <Link to="/list-property"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-ethio-primary text-white rounded-lg hover:bg-ethio-primary-dark transition ml-auto">
                            Create listing →
                          </Link>
                        )}
                        {p.verif_status === 'verified' && p.listing_id && (
                          <>
                            <Link to={`/property/${p.listing_id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-ethio-border rounded-lg text-ethio-muted hover:text-ethio-primary hover:border-ethio-primary transition ml-auto">
                              <Eye size={13} /> View listing
                            </Link>
                          </>
                        )}
                        {p.verif_status === 'rejected' && (
                          <Link to={`/add-property?edit=${p.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-red-500 text-white rounded-lg hover:bg-red-600 transition ml-auto">
                            Re-submit →
                          </Link>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Favorites tab ── */}
        {tab === 'favorites' && (
          <div>
            <h2 className="text-base font-bold text-ethio-ink mb-5">Favorite properties</h2>
            {favsLoading ? (
              <div className="flex justify-center py-12">
                <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
              </div>
            ) : favsError ? (
              <div className="text-center py-12">
                <p className="text-sm text-red-600 mb-3">{favsError}</p>
                <button onClick={fetchFavs} className="px-4 py-2 bg-ethio-primary text-white text-xs font-semibold rounded-full">Retry</button>
              </div>
            ) : favListings.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {favListings.map(p => (
                  <PropertyCard
                    key={p.id}
                    property={p}
                    isSaved={true}
                    favId={p._favId}
                    onSaveToggle={(listingId, nowSaved) => {
                      if (!nowSaved) {
                        // Remove from the favorites list immediately without a re-fetch
                        setFavorites(prev =>
                          prev.filter(f => {
                            const lid = String(f.property_listing?.id ?? f.property_listing)
                            return lid !== String(listingId)
                          })
                        )
                      }
                    }}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Heart size={36} />}
                text="No favorite properties yet."
              >
                <p className="text-sm text-ethio-muted mt-2">
                  Tap the heart on any listing to save it here.
                </p>
              </EmptyState>
            )}
          </div>
        )}

        {/* ── Verification tab ── */}
        {tab === 'verify' && (
          <div style={{ maxWidth: 520 }}>
            <h2 className="text-base font-bold text-ethio-ink mb-2">Verify your identity</h2>
            <p className="text-sm text-ethio-muted mb-6">Required to list properties and contact sellers.</p>
            {isAccountVerified ? (
              <div style={{ textAlign:'center', padding:'40px 0' }}>
                <div style={{ width:64, height:64, borderRadius:'50%', background:'#DCFCE7', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
                  <CheckCircle size={32} style={{ color:'#16A34A' }} />
                </div>
                <p style={{ fontWeight:700, fontSize:16, color:'#111827' }}>Identity verified!</p>
                <p style={{ fontSize:13, color:'#6B7280' }}>You can list and contact without restrictions.</p>
              </div>
            ) : (
              <>
                {verifyError && <div style={{ marginBottom:14, padding:'10px 14px', background:'#FEF2F2', border:'1px solid #FECACA', borderRadius:8, fontSize:13, color:'#DC2626' }}>{verifyError}</div>}
                <DocUpload label="ID document (Kebele ID or National ID)" hint="Click or drag to upload"
                  allowedTypes={ALLOWED_ID_TYPES} value={idFile} onChange={setIdFile} />
                <DocUpload label="Face photo — holding your ID" hint="Upload image file only"
                  allowedTypes={ALLOWED_FACE_TYPES} value={faceFile} onChange={setFaceFile} />
                <button onClick={handleVerify} disabled={verifyLoading}
                  style={{ width:'100%', padding:'13px', borderRadius:10, border:'none', background:verifyLoading?'#9CA3AF':'#01579B', color:'#fff', fontWeight:700, fontSize:15, cursor:verifyLoading?'not-allowed':'pointer' }}>
                  {verifyLoading
                    ? <span style={{ display:'inline-block', width:18, height:18, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin 0.7s linear infinite', verticalAlign:'middle' }} />
                    : 'Submit for verification'}
                </button>
              </>
            )}
          </div>
        )}

      </main>
      <Footer />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function EmptyState({ icon, text, children }) {
  return (
    <div className="flex flex-col items-center py-20 text-ethio-muted">
      <div className="mb-4 opacity-30">{icon}</div>
      <p className="text-base font-medium">{text}</p>
      {children}
    </div>
  )
}
