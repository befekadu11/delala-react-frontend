import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  MapPin, Bed, Bath, Ruler, Phone, MessageCircle, ShieldCheck,
  ArrowLeft, Images, Star, Heart, Building2, ChevronLeft, ChevronRight,
  CheckCircle2, Home, Tag, Eye, Calendar
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import {
  getListing, getListings, getPropertyImages, getPropertyTypes, getLocations,
  getFavorites, filterOwnFavorites, addFavorite, removeFavorite
} from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { formatPrice } from '../data/properties.js'
import { useAuth, resolveAvatarUrl } from '../context/AuthContext.jsx'
import { propertyLabel } from '../utils/propertyLabel.js'
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus.js'
import { getListingPlan } from '../utils/planHelper.js'
import PremiumBadge from '../components/PremiumBadge.jsx'

function normalise(l, images, typeMap = {}, locMap = {}) {
  const prop = l.property || {}
  const loc  = (typeof prop.location === 'object' && prop.location) ? prop.location : {}
  const propId = prop.id ?? l.property
  const myImages = (images || []).filter(img =>
    String(img.property) === String(propId) || String(img.property?.id) === String(propId)
  )
  const primaryImg = myImages.find(img => img.is_primary) || myImages[0]
  const plan = getListingPlan(l)

  const ownerId = prop.owner?.id ?? prop.owner ?? l.ownerId ?? l.owner
  const savedOwnerAvatar = ownerId ? localStorage.getItem(`ethiodelala_avatar_${ownerId}`) : null
  const rawAgentAvatar = prop.owner?.profile?.profile_picture
    || prop.owner?.profile_picture
    || prop.owner?.avatar_url
    || prop.owner?.avatarUrl
    || l.owner_avatar
    || savedOwnerAvatar
    || null

  const normalised = {
    ...l,
    listing:     l.listing_type  || l.listing  || '',
    type:        prop.property_type?.name || typeMap[prop.property_type?.id ?? prop.property_type] || prop.property_type || l.type || '',
    loc:         loc.sub_city || loc.neighborhood || locMap[prop.location?.id ?? prop.location] || l.loc || '',
    beds:        prop.bedrooms   ?? l.beds   ?? 0,
    baths:       prop.bathrooms  ?? l.baths  ?? 0,
    area:        prop.area_sqm   ?? l.area   ?? 0,
    img:         primaryImg?.image_url || l.img || '',
    description: prop.description || l.description || '',
    agent:       prop.owner?.full_name || l.owner_name || l.owner || l.agent || 'Property Owner',
    agentAvatar: resolveAvatarUrl(rawAgentAvatar),
    verified:    prop.owner?.phone_verified ?? l.is_verified ?? l.verified ?? false,
    agentPhone:  prop.owner?.phone_number || l.owner_phone || l.agentPhone || '',
    ownerId:     ownerId,
    plan:        plan,
  }
  normalised.title = propertyLabel(normalised)
  return normalised
}

export default function PropertyDetail() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const { isAuthenticated, user } = useAuth()

  const [property,  setProperty]  = useState(null)
  const [allImages, setAllImages] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState('')
  const [activeImg, setActiveImg] = useState(0)

  const [isFav,      setIsFav]      = useState(false)
  const [favId,      setFavId]      = useState(null)
  const [favLoading, setFavLoading] = useState(false)

  useEffect(() => {
    if (!isAuthenticated || !user) return
    getFavorites()
      .then(data => {
        const mine = filterOwnFavorites(data, user.id)
        const match = mine.find(f => String(f.property_listing?.id ?? f.property_listing) === String(id))
        if (match) { setIsFav(true); setFavId(match.id) }
        else        { setIsFav(false); setFavId(null) }
      })
      .catch(() => {})
  }, [id, isAuthenticated, user])

  const handleFavorite = async () => {
    if (!isAuthenticated) { navigate('/login', { state: { from: `/property/${id}` } }); return }
    if (favLoading) return
    setFavLoading(true)
    try {
      if (isFav && favId) {
        await removeFavorite(favId)
        setIsFav(false); setFavId(null)
      } else {
        const fav = await addFavorite({ property_listing: id, user: user?.id })
        setIsFav(true); setFavId(fav.id)
      }
    } catch (err) {
      console.error('[PropertyDetail] favorite toggle failed:', err?.response?.data ?? err?.message ?? err)
    } finally {
      setFavLoading(false)
    }
  }

  const fetchProperty = useCallback(() => {
    setError('')

    // Helper: given a listing object, fetch supporting data and set state
    const applyListing = (data) =>
      Promise.all([getPropertyImages(), getPropertyTypes(), getLocations()])
        .then(([images, types, locs]) => {
          const typeMap = Object.fromEntries((Array.isArray(types) ? types : []).map(t => [t.id, t.name]))
          const locMap  = Object.fromEntries((Array.isArray(locs)  ? locs  : []).map(l => [l.id, l.sub_city || l.neighborhood || '']))
          const norm = normalise(data, images, typeMap, locMap)
          setProperty(norm)
          const propId = data.property?.id ?? data.property
          const propImgs = (Array.isArray(images) ? images : []).filter(img =>
            String(img.property) === String(propId) || String(img.property?.id) === String(propId)
          )
          setAllImages(propImgs)
        })
        .catch(() => setProperty(normalise(data, [])))

    // First attempt: treat `id` as a listing PK
    getListing(id)
      .then(data => applyListing(data))
      .catch(err => {
        const status = err?.response?.status

        // 404 → `id` might be a property PK, not a listing PK.
        // Fetch all listings and find the one whose property.id matches.
        if (status === 404 || !status) {
          return getListings()
            .then(all => {
              const match = (Array.isArray(all) ? all : []).find(l =>
                String(l.property?.id ?? l.property) === String(id) ||
                String(l.id) === String(id)
              )
              if (match) return applyListing(match)
              setError('Property not found.')
            })
            .catch(() => setError(parseDRFError(err)))
        }

        // Any other error (401 already retried in getListing, 500, etc.)
        setError(parseDRFError(err))
      })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { setLoading(true); fetchProperty() }, [fetchProperty])
  useRefetchOnFocus(fetchProperty)

  const isOwnListing = user && property &&
    (String(property.ownerId) === String(user.id) ||
     String(property.owner)   === String(user.id) ||
     String(property.owner?.id) === String(user.id))

  const isActive = property?.status === 'published' || property?.status === 'active'

  const handleContact = (type) => {
    if (!isAuthenticated) { navigate('/login', { state: { from: `/property/${id}` } }); return }
    if (type === 'message') navigate(`/chat/${id}`)
    else if (type === 'call' && property.agentPhone) window.location.href = `tel:${property.agentPhone}`
  }

  const galleryImgs = allImages.length > 0
    ? allImages
    : property?.img ? [{ image_url: property.img }] : []

  if (loading) return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="flex flex-col items-center justify-center py-36 gap-4">
        <span className="inline-block w-10 h-10 border-4 border-ethio-primary/15 border-t-ethio-primary rounded-full animate-spin" />
        <p className="text-sm text-ethio-muted">Loading property… first load may take 30–60 s</p>
      </div>
      <Footer />
    </div>
  )

  if (error || !property) return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="flex flex-col items-center justify-center py-36 gap-4 text-ethio-muted">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background:'#E3F2FD' }}>
          <Building2 size={28} style={{ color:'#01579B' }} />
        </div>
        <p className="text-lg font-bold text-ethio-ink">{error || 'Property not found'}</p>
        <Link to="/properties" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ethio-primary hover:underline">
          <ArrowLeft size={14} /> Back to listings
        </Link>
      </div>
      <Footer />
    </div>
  )

  const isRent = property.listing === 'rent'

  return (
    <div className="min-h-screen" style={{ background:'linear-gradient(180deg, #F0F8FF 0%, #ffffff 240px)' }}>
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* Top bar */}
        <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
          <Link to="/properties"
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 hover:-translate-y-px"
            style={{ background:'#ffffff', border:'1.5px solid #D6E8F7', color:'#546E7A', boxShadow:'0 1px 4px rgba(1,87,155,0.07)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(1,87,155,0.3)'; e.currentTarget.style.color='#01579B' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='#D6E8F7'; e.currentTarget.style.color='#546E7A' }}>
            <ArrowLeft size={14} /> Back to properties
          </Link>

          {!isOwnListing && (
            <button onClick={handleFavorite} disabled={favLoading}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200"
              style={isFav ? {
                background:'#FEF2F2', border:'1.5px solid #FCA5A5', color:'#EF4444',
                boxShadow:'0 1px 4px rgba(239,68,68,0.12)', opacity: favLoading ? 0.5 : 1,
              } : {
                background:'#ffffff', border:'1.5px solid #D6E8F7', color:'#546E7A',
                boxShadow:'0 1px 4px rgba(1,87,155,0.07)', opacity: favLoading ? 0.5 : 1,
              }}>
              <Heart size={14} fill={isFav ? '#EF4444' : 'none'} stroke={isFav ? '#EF4444' : '#94A3B8'} strokeWidth={2} />
              {isFav ? 'Saved' : 'Save'}
            </button>
          )}
        </div>

        {/* Image gallery */}
        <div className="mb-8 grid gap-3 sm:grid-cols-2 relative">
          {/* Main image */}
          <div className="rounded-card-xl overflow-hidden relative"
            style={{ boxShadow:'0 4px 20px rgba(1,87,155,0.1)' }}>
            <div className="relative aspect-[4/3] overflow-hidden">
              {/* Listing badges */}
              <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 flex-wrap">
                <span className="badge" style={{
                  background: isRent ? '#01579B' : '#E07A3E', color:'#fff',
                  boxShadow: isRent ? '0 2px 8px rgba(1,87,155,0.45)' : '0 2px 8px rgba(224,122,62,0.45)',
                }}>
                  {isRent ? 'For Rent' : 'For Sale'}
                </span>
                <PremiumBadge property={property} plan={property.plan} />
              </div>
              {galleryImgs.length > 0 ? (
                <img src={galleryImgs[activeImg]?.image_url} alt={property.title}
                  className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center"
                  style={{ background:'#E3F2FD' }}>
                  <Building2 size={48} style={{ color:'#B3D9F5' }} />
                </div>
              )}
              {/* Gallery nav */}
              {galleryImgs.length > 1 && (
                <>
                  <button onClick={() => setActiveImg(i => (i - 1 + galleryImgs.length) % galleryImgs.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full transition-all"
                    style={{ width:36, height:36, background:'rgba(255,255,255,0.9)', boxShadow:'0 2px 8px rgba(0,0,0,0.15)', border:'none', cursor:'pointer' }}>
                    <ChevronLeft size={18} style={{ color:'#0D1B2A' }} />
                  </button>
                  <button onClick={() => setActiveImg(i => (i + 1) % galleryImgs.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full transition-all"
                    style={{ width:36, height:36, background:'rgba(255,255,255,0.9)', boxShadow:'0 2px 8px rgba(0,0,0,0.15)', border:'none', cursor:'pointer' }}>
                    <ChevronRight size={18} style={{ color:'#0D1B2A' }} />
                  </button>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ background:'rgba(0,0,0,0.55)', backdropFilter:'blur(8px)' }}>
                    <Images size={11} className="inline mr-1" />{activeImg + 1}/{galleryImgs.length}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Thumbnail grid */}
          <div className="grid gap-3" style={{ gridTemplateRows:'1fr 1fr' }}>
            {[0, 1].map(i => {
              const img = galleryImgs.filter(img => img.image_url !== galleryImgs[activeImg]?.image_url)[i]
              return (
                <div key={i} onClick={() => img && setActiveImg(galleryImgs.indexOf(img))}
                  className="rounded-card-lg overflow-hidden cursor-pointer"
                  style={{ boxShadow:'0 2px 12px rgba(1,87,155,0.08)' }}>
                  <div className="aspect-[2/1] overflow-hidden" style={{ background:'#E3F2FD' }}>
                    {img
                      ? <img src={img.image_url} alt={`Photo ${i + 2}`} className="h-full w-full object-cover hover:scale-105 transition-transform duration-500" />
                      : <div className="h-full w-full flex items-center justify-center">
                          <Building2 size={24} style={{ color:'#B3D9F5' }} />
                        </div>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Content */}
        <div className="grid gap-8 lg:grid-cols-[1.65fr_0.85fr]">

          {/* Left column */}
          <div>
            {/* Status badges */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="badge badge-primary">
                <Home size={11} /> {isRent ? 'Rental' : 'For Sale'}
              </span>
              {property.verified && (
                <span className="badge badge-verified flex items-center gap-1">
                  <ShieldCheck size={11} /> Verified owner
                </span>
              )}
              {property.type && (
                <span className="badge badge-primary">
                  <Tag size={11} /> {property.type}
                </span>
              )}
            </div>

            {/* Title & location */}
            <h1 className="text-2xl font-black text-ethio-ink mb-2" style={{ letterSpacing:'-0.025em' }}>
              {property.title}
            </h1>
            {property.loc && (
              <p className="flex items-center gap-2 text-sm text-ethio-muted mb-5">
                <MapPin size={15} style={{ color:'#01579B', flexShrink:0 }} /> {property.loc}
              </p>
            )}

            {/* Metadata bar */}
            <div className="flex flex-wrap items-center gap-3 rounded-card p-4 mb-6 border"
              style={{ background:'#F5FAFF', borderColor:'#D6E8F7' }}>
              {property.beds  > 0 && <span className="flex items-center gap-2 text-sm text-ethio-muted"><Bed  size={16} style={{ color:'#01579B' }} /><strong>{property.beds}</strong> Beds</span>}
              {property.baths > 0 && <span className="flex items-center gap-2 text-sm text-ethio-muted"><Bath size={16} style={{ color:'#01579B' }} /><strong>{property.baths}</strong> Baths</span>}
              {property.area  > 0 && <span className="flex items-center gap-2 text-sm text-ethio-muted"><Ruler size={16} style={{ color:'#01579B' }} /><strong>{property.area}</strong> m²</span>}
            </div>

            {/* Price card */}
            <div className="rounded-card-xl border border-ethio-border mb-6 p-5"
              style={{ background:'#ffffff', boxShadow:'0 2px 12px rgba(1,87,155,0.07)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Star size={16} className="text-amber-400 fill-amber-400" />
                <span className="text-sm font-bold text-ethio-ink">Asking Price</span>
              </div>
              <div className="font-display font-black text-3xl text-ethio-primary" style={{ letterSpacing:'-0.025em' }}>
                {formatPrice(Number(property.price) || 0, property.listing)}
              </div>
              {isRent && <p className="text-xs text-ethio-muted mt-1">per month · negotiable</p>}
            </div>

            {/* Description */}
            {property.description && (
              <div className="rounded-card-xl border border-ethio-border mb-6 p-5"
                style={{ background:'#ffffff', boxShadow:'0 2px 12px rgba(1,87,155,0.07)' }}>
                <div className="flex items-center gap-2 mb-3">
                  <Eye size={16} style={{ color:'#01579B' }} />
                  <p className="text-base font-bold text-ethio-ink">Overview</p>
                </div>
                <p className="text-sm leading-7 text-ethio-muted">{property.description}</p>
              </div>
            )}

            {/* Map */}
            <div className="rounded-card-xl border border-ethio-border overflow-hidden"
              style={{ boxShadow:'0 2px 12px rgba(1,87,155,0.07)' }}>
              <div className="flex items-center gap-2 px-5 py-3 border-b border-ethio-border"
                style={{ background:'#F5FAFF' }}>
                <MapPin size={15} style={{ color:'#01579B' }} />
                <p className="text-sm font-bold text-ethio-ink">Location</p>
              </div>
              <div style={{ aspectRatio:'16/9', width:'100%' }}>
                <iframe
                  title="Property location"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent((property.loc || 'Addis Ababa') + ', Ethiopia')}&output=embed`}
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          <aside>
            <div className="sticky top-24 rounded-card-2xl border overflow-hidden"
              style={{
                background:'#ffffff', borderColor:'#D6E8F7',
                boxShadow:'0 8px 32px -8px rgba(1,87,155,0.18), 0 2px 8px rgba(1,87,155,0.06)',
              }}>
              {/* Owner header */}
              <div className="px-5 py-5 border-b border-ethio-border text-center"
                style={{ background:'linear-gradient(135deg, #F0F8FF 0%, #ffffff 100%)' }}>
                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full text-2xl font-black text-white overflow-hidden"
                  style={{ background:'linear-gradient(135deg, #01579B 0%, #29B6F6 100%)', boxShadow:'0 6px 18px -4px rgba(1,87,155,0.45)' }}>
                  {property.agentAvatar ? (
                    <img src={property.agentAvatar} alt={property.agent} className="h-full w-full object-cover" />
                  ) : (
                    property.agent?.[0]?.toUpperCase() ?? 'O'
                  )}
                </div>
                <p className="text-base font-black text-ethio-ink">{property.agent || 'Property Owner'}</p>
                {property.verified && (
                  <span className="mt-2 inline-flex items-center gap-1.5 badge badge-verified">
                    <ShieldCheck size={11} /> Verified Owner
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="p-5">
                {isOwnListing ? (
                  <p className="rounded-xl p-4 text-center text-sm text-ethio-muted"
                    style={{ background:'#F5FAFF', border:'1px solid #D6E8F7' }}>
                    This is your listing. Manage it from your{' '}
                    <Link to="/profile" className="font-bold text-ethio-primary underline">profile</Link>.
                  </p>
                ) : !isActive ? (
                  <p className="rounded-xl p-4 text-center text-sm text-ethio-muted"
                    style={{ background:'#F5FAFF', border:'1px solid #D6E8F7' }}>
                    This listing is not currently available.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <button onClick={() => handleContact('message')}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold text-white py-3 transition-all hover:-translate-y-px btn-shine"
                      style={{ background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)' }}>
                      <MessageCircle size={15} /> Send Message
                    </button>
                    <button onClick={() => handleContact('call')}
                      disabled={!property.agentPhone}
                      title={property.agentPhone ? `Call ${property.agentPhone}` : 'No phone available'}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold py-3 transition-all hover:-translate-y-px disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ background:'#ffffff', border:'1.5px solid #D6E8F7', color:'#0D1B2A', boxShadow:'0 1px 4px rgba(1,87,155,0.07)' }}>
                      <Phone size={15} style={{ color:'#01579B' }} /> Call Owner
                    </button>
                  </div>
                )}

                {/* Favorite */}
                {!isOwnListing && (
                  <button onClick={handleFavorite} disabled={favLoading}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all"
                    style={isFav ? {
                      background:'#FEF2F2', border:'1.5px solid #FCA5A5', color:'#EF4444', opacity: favLoading ? 0.5 : 1,
                    } : {
                      background:'#F5FAFF', border:'1.5px solid #D6E8F7', color:'#546E7A', opacity: favLoading ? 0.5 : 1,
                    }}>
                    <Heart size={14} fill={isFav ? '#EF4444' : 'none'} stroke={isFav ? '#EF4444' : '#94A3B8'} strokeWidth={2} />
                    {isFav ? 'Saved to favorites' : 'Save to favorites'}
                  </button>
                )}

                {/* Key facts */}
                <div className="mt-5 pt-5 border-t border-ethio-border space-y-2.5">
                  {[
                    [CheckCircle2, 'Verified listing'],
                    [ShieldCheck, 'ID-checked owner'],
                    [Calendar, 'Instant inquiry response'],
                  ].map(([Icon, text]) => (
                    <div key={text} className="flex items-center gap-2 text-xs text-ethio-muted">
                      <Icon size={13} style={{ color:'#01579B', flexShrink:0 }} />
                      {text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}