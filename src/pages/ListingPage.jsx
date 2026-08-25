/**
 * ListingPage.jsx
 *
 * Business rules implemented:
 *  - Rule 6: A property must be VERIFIED before it can be listed.
 *    Only properties with verif_status === 'verified' AND no existing active listing
 *    are selectable here. Pending and rejected properties are displayed with their
 *    status but cannot be selected.
 *  - Rule 6: Creating a listing happens here (not in AddProperty).
 *    After the user picks a plan on PaymentPage and "pays", the listing is created.
 *  - Rule 7: Payment is a future TODO; for now we create the listing immediately
 *    and publish it right after creation (see PaymentPage.jsx). The payment
 *    step is preserved in the flow for when a real gateway is added.
 */
import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Pencil, Clock, XCircle, CheckCircle, Lock, BarChart3, ArrowRight, Building2, MapPin, BadgeCheck, Zap, Sparkles } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import PremiumBadge from '../components/PremiumBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getMyProperties, getListings, getVerifications, getPropertyImages, getPropertyTypes, getLocations } from '../services/propertyService.js'
import { getListingPlan, isBoosted, isPremiumBoosted } from '../utils/planHelper.js'
import { parseDRFError } from '../services/api.js'
import { formatPrice } from '../data/properties.js'
import { propertyLabel } from '../utils/propertyLabel.js'
const VS = {
  pending:  { label: 'Pending verification', bg: '#FEF9C3', color: '#854D0E', icon: Clock       },
  verified: { label: 'Verified',             bg: '#DCFCE7', color: '#166534', icon: CheckCircle  },
  rejected: { label: 'Rejected',             bg: '#FEE2E2', color: '#991B1B', icon: XCircle      },
}

// property_type/location come back as bare FK IDs, not expanded objects —
// typeMap/locMap resolve those IDs to their real name (see UserProfile.jsx
// for the same pattern).
function normalise(p, listings, verifs, images, typeMap = {}, locMap = {}) {
  const loc    = p.location || {}
  const linked = listings.find(l =>
    String(l.property) === String(p.id) || String(l.property?.id) === String(p.id)
  )
  const verif = verifs.find(v =>
    String(v.property) === String(p.id) || String(v.property?.id) === String(p.id)
  )
  // Images live on the separate /api/properties/images/ endpoint — the
  // properties list response never nests them (confirmed via Django admin).
  const myImages = (images || []).filter(img =>
    String(img.property) === String(p.id) || String(img.property?.id) === String(p.id)
  )
  const primaryImg = myImages.find(img => img.is_primary) || myImages[0]
  return {
    ...p,
    loc:           loc.sub_city || loc.neighborhood || locMap[p.location] || '',
    type:          p.property_type?.name || typeMap[p.property_type] || p.property_type || '',
    beds:          p.bedrooms  ?? 0,
    baths:         p.bathrooms ?? 0,
    area:          p.area_sqm  ?? 0,
    img:           primaryImg?.image_url || '',
    // Listing data
    listing_id:     linked?.id           || null,
    listing_status: linked?.status       || null,
    price:          linked?.price        || 0,
    listing_type:   linked?.listing_type || 'sale',
    // Verification — Rule 5/6
    verif_status:   verif?.status  || 'pending',
    verif_remarks:  verif?.remarks || '',
    // Selectable only if verified AND not already listed
    selectable: (verif?.status === 'verified') && !linked,
  }
}

export default function ListingPage() {
  const { user }   = useAuth()
  const navigate   = useNavigate()

  const [properties, setProperties] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  const [selected,   setSelected]   = useState(new Set())

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setLoading(true)
    setError('')
    Promise.all([getMyProperties(), getListings(), getVerifications(), getPropertyImages(), getPropertyTypes(), getLocations()])
      .then(([props, listings, verifs, images, types, locs]) => {
        if (cancelled) return
        const mine = (Array.isArray(props) ? props : [])
          .filter(p => String(p.owner) === String(user.id))
        const lArr = Array.isArray(listings) ? listings : []
        const vArr = Array.isArray(verifs)   ? verifs   : []
        const iArr = Array.isArray(images)   ? images   : []
        const typeMap = Object.fromEntries((Array.isArray(types) ? types : []).map(t => [t.id, t.name]))
        const locMap  = Object.fromEntries((Array.isArray(locs)  ? locs  : []).map(l => [l.id, l.sub_city || l.neighborhood || '']))
        setProperties(mine.map(p => normalise(p, lArr, vArr, iArr, typeMap, locMap)))
      })
      .catch(err => { if (!cancelled) setError(parseDRFError(err)) })
      .finally(()  => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [user])

  const toggle = (id) => {
    const prop = properties.find(p => p.id === id)
    if (!prop?.selectable) return          // block non-verified
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleContinue = () => {
    if (selected.size === 0) return
    const selectedProps = properties.filter(p => selected.has(p.id))
    navigate('/payment', { state: { selectedIds: [...selected], selectedProps } })
  }

  const selectable = properties.filter(p => p.selectable)
  const selCount   = selected.size

  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f3faff_0%,#ffffff_220px)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* ── Section header ── */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <div className="section-chip mb-3">
              <BarChart3 size={11} /> CREATE LISTING
            </div>
            <h1 className="text-2xl font-black tracking-tight text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
              Make your property visible
            </h1>
            <p className="mt-1 max-w-xl text-sm text-ethio-muted">Choose a verified property to shape its public presence and unlock the right visibility plan.</p>
          </div>
          <Link to="/profile"
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap"
            style={{ background:'#fff', border:'1.5px solid #D6E8F7', color:'#546E7A', boxShadow:'0 1px 4px rgba(1,87,155,0.07)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(1,87,155,0.3)'; e.currentTarget.style.color='#01579B' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='#D6E8F7'; e.currentTarget.style.color='#546E7A' }}>
            Back to profile
          </Link>
        </div>

        {/* Rule 6 info */}
        <div className="mb-6 flex gap-3 rounded-card-xl border border-ethio-primary/15 p-4 text-sm"
          style={{ background:'linear-gradient(135deg, #E3F2FD 0%, #ffffff 100%)' }}>
          <BadgeCheck size={18} className="mt-0.5 shrink-0 text-ethio-primary" />
          <p style={{ color:'#0D1B2A' }}>Only <strong>verified properties</strong> can be listed. Pending and rejected properties must complete verification first.</p>
        </div>

        {loading && (
          <div className="flex flex-col items-center py-16 gap-3">
            <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
            <p className="text-sm text-ethio-muted">Loading your properties…</p>
          </div>
        )}

        {!loading && error && (
          <div className="text-center py-12">
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button onClick={() => window.location.reload()}
              className="px-4 py-2 bg-ethio-primary text-white text-xs font-semibold rounded-full">Retry</button>
          </div>
        )}

        {!loading && !error && (
          <>
            {properties.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm text-ethio-muted mb-4">No properties yet. Add one first.</p>
                <Link to="/add-property"
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-ethio-primary text-white text-sm font-semibold rounded-full hover:bg-ethio-primary-dark transition">
                  + Add property
                </Link>
              </div>
            ) : (
              <>
                <div className="space-y-2.5 mb-6">
                  {properties.map(p => {
                    const vs         = VS[p.verif_status] || VS.pending
                    const VIcon      = vs.icon
                    const isSelected = selected.has(p.id)
                    const blocked    = !p.selectable
                    return (
                      <div key={p.id} onClick={() => toggle(p.id)}
                        className="flex items-center gap-4 transition-all duration-200"
                        style={{
                          padding:'14px 16px',
                          borderRadius:16,
                          background: isSelected ? '#E3F2FD' : blocked ? '#F8FCFF' : '#ffffff',
                          border: `1.5px solid ${isSelected ? '#29B6F6' : '#D6E8F7'}`,
                          boxShadow: isSelected ? '0 4px 16px -6px rgba(41,182,246,0.3)' : '0 1px 4px rgba(1,87,155,0.05)',
                          cursor: blocked ? 'not-allowed' : 'pointer',
                          opacity: blocked ? 0.65 : 1,
                          transform: !blocked && !isSelected ? 'translateY(0)' : 'none',
                        }}
                        onMouseEnter={e => { if (!blocked && !isSelected) { e.currentTarget.style.borderColor='rgba(1,87,155,0.3)'; e.currentTarget.style.transform='translateY(-1px)' } }}
                        onMouseLeave={e => { if (!blocked && !isSelected) { e.currentTarget.style.borderColor='#D6E8F7'; e.currentTarget.style.transform='translateY(0)' } }}>

                        {/* Thumbnail */}
                        <div className="rounded-card overflow-hidden shrink-0 flex items-center justify-center"
                          style={{ width:52, height:44, background:'#E3F2FD' }}>
                          {p.img
                            ? <img src={p.img} alt="" className="w-full h-full object-cover" />
                            : <Building2 size={18} style={{ color:'#B3D9F5' }} />}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-ethio-ink truncate mb-1">{propertyLabel(p)}</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {p.loc && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ethio-muted">
                                <MapPin size={9} /> {p.loc}
                              </span>
                            )}
                            <span className="badge" style={{ background:vs.bg, color:vs.color, fontSize:10, display:'inline-flex', alignItems:'center', gap:3 }}>
                              <VIcon size={9} /> {vs.label}
                            </span>
                            {p.listing_id && (
                              <div className="inline-flex items-center gap-1.5 flex-wrap">
                                <PremiumBadge plan={getListingPlan({ id: p.listing_id, property: p.id })} size="sm" />
                                <span className="badge" style={{ background:'#DBEAFE', color:'#1D4ED8', fontSize:10 }}>
                                  Already listed
                                </span>
                              </div>
                            )}
                            {p.verif_status==='rejected' && p.verif_remarks && (
                              <span className="text-[10px] text-red-600 truncate max-w-[180px]">{p.verif_remarks}</span>
                            )}
                          </div>
                        </div>

                        {/* Selector or Upgrade Action */}
                        <div className="shrink-0">
                          {p.listing_id ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                navigate('/payment', {
                                  state: {
                                    selectedProps: [p],
                                    isUpgrade: true,
                                    existingListingId: p.listing_id,
                                    defaultPlan: isBoosted({ id: p.listing_id, property: p.id }) ? 'premium' : 'boost',
                                  }
                                })
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition cursor-pointer shadow-sm"
                            >
                              <Zap size={11} /> Upgrade Plan
                            </button>
                          ) : blocked ? (
                            <Link to={`/add-property?edit=${p.id}`} onClick={e=>e.stopPropagation()}
                              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all"
                              style={{ background:'#F5FAFF', border:'1px solid #D6E8F7', color:'#546E7A' }}
                              onMouseEnter={e=>{e.currentTarget.style.color='#01579B';e.currentTarget.style.borderColor='rgba(1,87,155,0.3)'}}
                              onMouseLeave={e=>{e.currentTarget.style.color='#546E7A';e.currentTarget.style.borderColor='#D6E8F7'}}
                              title="Edit property">
                              <Pencil size={13} />
                            </Link>
                          ) : (
                            <div className="w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all"
                              style={{
                                borderColor: isSelected ? '#01579B' : '#D6E8F7',
                                background:  isSelected ? '#01579B' : '#ffffff',
                              }}>
                              {isSelected && (
                                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                                  <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {selectable.length === 0 && (
                  <div className="mb-6 flex gap-3 rounded-card-xl border p-4 text-sm"
                    style={{ background:'#FFFBEB', borderColor:'#FDE68A', color:'#92400E' }}>
                    <Lock size={16} style={{ flexShrink:0, marginTop:2 }} />
                    <div>
                      None of your properties are eligible yet. Properties must be <strong>verified</strong> before listing.
                      <Link to="/add-property" className="block mt-1.5 font-bold" style={{ color:'#92400E', textDecoration:'underline' }}>
                        Add a new property →
                      </Link>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-ethio-muted mb-4">
                  <span className="font-medium">{selCount} of {selectable.length} eligible propert{selectable.length===1?'y':'ies'} selected</span>
                </div>

                <button onClick={handleContinue} disabled={selCount===0}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold text-white transition-all duration-200 hover:-translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  style={{
                    padding:'14px',
                    background:'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)',
                    boxShadow:'0 4px 18px -4px rgba(1,87,155,0.5), inset 0 1px 0 rgba(255,255,255,0.15)',
                  }}>
                  Continue to listing plan <ArrowRight size={15} />
                </button>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
