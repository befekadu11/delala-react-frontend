import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { MapPin, Bed, Bath, Ruler, Phone, MessageCircle, ShieldCheck, ArrowLeft, Images, Home, Star, Heart } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { getListing, getPropertyImages, getPropertyTypes, getLocations, getFavorites, addFavorite, removeFavorite } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { formatPrice } from '../data/properties.js'
import { useAuth } from '../context/AuthContext.jsx'
import { propertyLabel } from '../utils/propertyLabel.js'
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus.js'

// Normalise backend listing shape → UI shape
// NOTE: images live on the separate /api/properties/images/ endpoint — the
// listing/property response never nests them (confirmed via Django admin) —
// so `images` (fetched separately) must be passed in and matched by property id.
// property_type/location come back as bare FK IDs, not expanded objects —
// typeMap/locMap resolve those IDs to their real name (see UserProfile.jsx
// for the same pattern).
function normalise(l, images, typeMap = {}, locMap = {}) {
  const prop = l.property || {}
  const loc  = (typeof prop.location === 'object' && prop.location) ? prop.location : {}
  const propId = prop.id ?? l.property
  const myImages = (images || []).filter(img =>
    String(img.property) === String(propId) || String(img.property?.id) === String(propId)
  )
  const primaryImg = myImages.find(img => img.is_primary) || myImages[0]
  const normalised = {
    ...l,
    listing:   l.listing_type  || l.listing  || '',
    type:      prop.property_type?.name || typeMap[prop.property_type?.id ?? prop.property_type] || prop.property_type || l.type || '',
    loc:       loc.neighborhood || loc.sub_city || locMap[prop.location?.id ?? prop.location] || l.loc || '',
    beds:      prop.bedrooms   ?? l.beds   ?? 0,
    baths:     prop.bathrooms  ?? l.baths  ?? 0,
    area:      prop.area_sqm   ?? l.area   ?? 0,
    img:       primaryImg?.image_url || l.img || '',
    // description lives on the nested Property object, not the Listing —
    // spreading ...l alone never picks it up since Listing has no field
    // of its own by that name.
    description: prop.description || l.description || '',
    agent:     l.property?.owner?.full_name   || l.owner_name  || l.agent  || '',
    verified:  l.property?.owner?.phone_verified ?? l.is_verified ?? l.verified ?? false,
    agentPhone:l.property?.owner?.phone_number  || l.owner_phone || l.agentPhone || '',
    // Keep owner id available for isOwnListing check in the component
    ownerId:   l.property?.owner?.id ?? l.owner ?? null,
  }
  // Always build the display title from type + address — don't trust
  // whatever is stored in the backend's title field (see propertyLabel.js).
  normalised.title = propertyLabel(normalised)
  return normalised
}

export default function PropertyDetail() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const { isAuthenticated, user } = useAuth()

  const [property, setProperty] = useState(null)
  const [allImages, setAllImages] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')

  // ── Favorite state ──────────────────────────────────────────────────────────
  const [isFav,       setIsFav]       = useState(false)
  const [favId,       setFavId]       = useState(null)
  const [favLoading,  setFavLoading]  = useState(false)

  // Load favorite state for this listing once the user is authenticated
  useEffect(() => {
    if (!isAuthenticated) return
    getFavorites()
      .then(data => {
        if (!Array.isArray(data)) return
        const match = data.find(f =>
          String(f.property_listing?.id ?? f.property_listing) === String(id)
        )
        if (match) { setIsFav(true); setFavId(match.id) }
        else        { setIsFav(false); setFavId(null) }
      })
      .catch(() => {})
  }, [id, isAuthenticated])

  const handleFavorite = async () => {
    if (!isAuthenticated) { navigate('/login', { state: { from: `/property/${id}` } }); return }
    if (favLoading) return
    setFavLoading(true)
    try {
      if (isFav && favId) {
        await removeFavorite(favId)
        setIsFav(false); setFavId(null)
      } else {
        const fav = await addFavorite({ property_listing: id })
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
    getListing(id)
      .then(data =>
        Promise.all([getPropertyImages(), getPropertyTypes(), getLocations()])
          .then(([images, types, locs]) => {
            const typeMap = Object.fromEntries((Array.isArray(types) ? types : []).map(t => [t.id, t.name]))
            const locMap  = Object.fromEntries((Array.isArray(locs)  ? locs  : []).map(l => [l.id, l.neighborhood || l.sub_city || '']))
            const norm = normalise(data, images, typeMap, locMap)
            setProperty(norm)
            // Keep all images for this property available for the gallery
            const propId = data.property?.id ?? data.property
            setAllImages((Array.isArray(images) ? images : []).filter(img =>
              String(img.property) === String(propId) || String(img.property?.id) === String(propId)
            ))
          })
          .catch(() => setProperty(normalise(data, [])))
      )
      .catch(err => setError(parseDRFError(err)))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    setLoading(true)
    fetchProperty()
  }, [fetchProperty])

  // Silently re-fetch when the user tabs back or the window regains focus
  useRefetchOnFocus(fetchProperty)

  // Rule 16/20: user cannot contact their own listing's owner
  const isOwnListing = user && property &&
    (String(property.ownerId) === String(user.id) ||
     String(property.owner)   === String(user.id) ||
     String(property.owner?.id) === String(user.id))

  // Rule 11/17: contact is only available on published/active listings
  const isActive = property?.status === 'published' || property?.status === 'active'

  const handleContact = (type) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/property/${id}` } })
      return
    }
    if (type === 'message') navigate(`/chat/${id}`)
    else if (type === 'call') {
      // Only dial if we have a real number — never fall back to a placeholder
      if (property.agentPhone) {
        window.location.href = `tel:${property.agentPhone}`
      }
    }
  }

  if (loading) {
    return (
      <div className="page-shell min-h-screen bg-white">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <span className="inline-block w-10 h-10 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
          <p className="text-sm text-ethio-muted">Loading property… (first load may take 30–60 s)</p>
        </div>
        <Footer />
      </div>
    )
  }

  if (error || !property) {
    return (
      <div className="page-shell min-h-screen bg-white">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-32 text-ethio-muted gap-3">
          <p className="text-xl font-semibold">{error || 'Property not found'}</p>
          <Link to="/properties" className="text-ethio-primary hover:underline text-sm">← Back to listings</Link>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f3faff_0%,#ffffff_220px)]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/properties" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-sky-200 hover:text-sky-700">
            <ArrowLeft size={15} /> Back to properties
          </Link>

          {/* Favorite button in the page header */}
          <button
            onClick={handleFavorite}
            disabled={favLoading}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold shadow-sm transition
              ${isFav
                ? 'border-red-200 bg-red-50 text-red-500 hover:bg-red-100'
                : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-400'}
              ${favLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart size={15} fill={isFav ? 'currentColor' : 'none'} strokeWidth={2} />
            {isFav ? 'Saved' : 'Save'}
          </button>
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          <div className="relative overflow-hidden rounded-[28px] border border-sky-100 bg-white p-2 shadow-[0_20px_60px_-28px_rgba(19,78,130,0.2)]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px]">
              <span className="absolute left-3 top-3 z-10 rounded-full bg-[#01579B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                {property.listing === 'sale' ? 'For sale' : 'For rent'}
              </span>
              {property.img ? (
                <img src={property.img} alt={property.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-sky-50 text-sm font-medium text-slate-500">No photo</div>
              )}
            </div>
          </div>

          <div className="grid gap-3">
            {[1, 2].map(i => {
              const extra = allImages.filter(img => img.image_url !== property.img)[i - 1]
              return (
                <div key={i} className="overflow-hidden rounded-[24px] border border-sky-100 bg-white p-2 shadow-[0_20px_60px_-28px_rgba(19,78,130,0.2)]">
                  <div className="aspect-[2/1] overflow-hidden rounded-[18px] bg-sky-50">
                    {extra ? <img src={extra.image_url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" /> : <div className="h-full w-full bg-sky-50" />}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.6fr_0.9fr]">
          <div>
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
                <Home size={13} /> {property.listing === 'sale' ? 'Sale' : 'Rent'}
              </span>
              {property.verified && (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <ShieldCheck size={13} /> Verified owner
                </span>
              )}
            </div>

            <h1 className="text-3xl font-black tracking-tight text-slate-900">{property.title}</h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <MapPin size={15} className="text-sky-700" /> {property.loc}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {property.beds > 0 && <span className="inline-flex items-center gap-2"><Bed size={15} className="text-sky-700" /> {property.beds} Beds</span>}
              {property.baths > 0 && <span className="inline-flex items-center gap-2"><Bath size={15} className="text-sky-700" /> {property.baths} Baths</span>}
              {property.area > 0 && <span className="inline-flex items-center gap-2"><Ruler size={15} className="text-sky-700" /> {property.area} m²</span>}
            </div>

            <div className="mt-6 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <Star size={18} className="text-amber-500 fill-amber-500" />
                <p className="text-lg font-bold text-slate-900">Price</p>
              </div>
              <p className="text-3xl font-black tracking-tight text-[#01579B]">{formatPrice(Number(property.price) || 0, property.listing)}</p>
            </div>

            {property.description && (
              <div className="mt-6 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <Images size={18} className="text-sky-700" />
                  <p className="text-lg font-bold text-slate-900">Overview</p>
                </div>
                <p className="text-sm leading-7 text-slate-600">{property.description}</p>
              </div>
            )}

            <div className="mt-6 overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                <MapPin size={16} className="text-sky-700" />
                <p className="text-base font-bold text-slate-900">Location</p>
              </div>
              <div className="aspect-[16/9] w-full bg-sky-50">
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

          <aside className="lg:pt-2">
            <div className="sticky top-24 rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_20px_60px_-32px_rgba(1,87,155,0.22)]">
              <div className="mb-5 flex flex-col items-center text-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#01579B] to-[#29B6F6] text-xl font-black text-white shadow-lg shadow-sky-500/20">
                  {property.agent?.[0]?.toUpperCase() ?? 'B'}
                </div>
                <p className="text-lg font-black text-slate-900">{property.agent || 'Property Owner'}</p>
                {property.verified && (
                  <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                    <ShieldCheck size={12} /> Verified
                  </span>
                )}
              </div>

              {isOwnListing ? (
                <p className="rounded-2xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-600">
                  This is your listing. Manage it from your <Link to="/profile" className="font-bold text-[#01579B] underline">profile</Link>.
                </p>
              ) : !isActive ? (
                <p className="rounded-2xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-600">
                  This listing is not currently available for contact.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  <button onClick={() => handleContact('message')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#01579B] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:bg-[#013d6e]">
                    <MessageCircle size={15} /> Message
                  </button>
                  <button onClick={() => handleContact('call')} disabled={!property.agentPhone} title={property.agentPhone ? `Call ${property.agentPhone}` : 'Phone number not available'} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-sky-200 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50">
                    <Phone size={15} /> Call
                  </button>
                </div>
              )}

              {/* Favorite button — always shown regardless of own/contact state */}
              {!isOwnListing && (
                <button
                  onClick={handleFavorite}
                  disabled={favLoading}
                  className={`mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition
                    ${isFav
                      ? 'border-red-200 bg-red-50 text-red-500 hover:bg-red-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-400'}
                    ${favLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <Heart size={15} fill={isFav ? 'currentColor' : 'none'} strokeWidth={2} />
                  {isFav ? 'Saved to favorites' : 'Save to favorites'}
                </button>
              )}
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}
