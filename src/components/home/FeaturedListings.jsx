import { useRef, useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles, Zap, Star, ChevronLeft, ChevronRight, ArrowRight,
  MapPin, Bed, Bath, Ruler, Heart, Check,
} from 'lucide-react'
import { getListings, getPropertyImages, getPropertyTypes, getLocations,
         addFavorite, removeFavorite, getFavorites, getPayments } from '../../services/propertyService.js'
import { formatPrice } from '../../data/properties.js'
import { propertyLabel } from '../../utils/propertyLabel.js'
import { useAuth } from '../../context/AuthContext.jsx'

// ── Normalise a listing into display shape ────────────────────────────────────
// Images are matched by property id. property_type / location come as nested
// objects (from ListingPropertySerializer) so we read .name / .neighborhood
// directly, with typeMap/locMap as fallbacks for bare-id responses.
function normalise(l, images, typeMap = {}, locMap = {}) {
  const prop   = (typeof l.property === 'object' && l.property) ? l.property : {}
  const loc    = (typeof prop.location === 'object' && prop.location) ? prop.location : {}
  const propId = prop.id ?? l.property

  const myImages = (images || []).filter(img =>
    String(img.property) === String(propId) ||
    String(img.property?.id) === String(propId)
  )
  const primaryImg = myImages.find(img => img.is_primary) || myImages[0]

  const normalised = {
    ...l,
    listing:    l.listing_type || '',
    type:       prop.property_type?.name
                  || typeMap[prop.property_type?.id ?? prop.property_type]
                  || String(prop.property_type || '') || '',
    loc:        loc.neighborhood || loc.sub_city
                  || locMap[prop.location?.id ?? prop.location] || '',
    beds:       prop.bedrooms  ?? 0,
    baths:      prop.bathrooms ?? 0,
    area:       prop.area_sqm  ?? 0,
    img:        primaryImg?.image_url || '',
    agent:      prop.owner?.full_name || l.owner_name || '',
    verified:   prop.owner?.phone_verified ?? l.is_verified ?? false,
    agentPhone: prop.owner?.phone_number   || l.owner_phone || '',
    status:     l.status || 'published',
    price:      Number(l.price) || 0,
    // boosted flag — set later when payments are loaded
    boosted:    false,
  }
  normalised.title = propertyLabel(normalised)
  return normalised
}

// ── Plan badge config ─────────────────────────────────────────────────────────
const PLAN_BADGE = {
  boost:   { label: 'Boost',   icon: <Zap  size={11} />, bg: '#01579B', text: '#fff' },
  premium: { label: 'Premium', icon: <Star size={11} />, bg: '#7C3AED', text: '#fff' },
}

// ── Listing card (defined at module level — never remount on parent re-render) ─
function ListingCard({ p, showBadge, savedIds, savingId, onSave }) {
  const isSaved  = savedIds.has(String(p.id))
  const isSaving = savingId === p.id

  return (
    <article className="property-card min-w-[320px] sm:min-w-[360px] rounded-2xl overflow-hidden card-3d glow-ring flex-shrink-0">
      <Link to={`/property/${p.id}`} className="block">
        <div className="property-card-image relative h-56 img-zoom overflow-hidden">
          {p.img
            ? <img src={p.img} className="w-full h-full object-cover" alt={p.title} loading="lazy" />
            : <div className="w-full h-full bg-ethio-tint flex items-center justify-center text-ethio-muted text-sm">No photo</div>}

          {showBadge && PLAN_BADGE[p.plan] && (
            <div className="absolute top-3 left-14 flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold"
              style={{ background: PLAN_BADGE[p.plan].bg, color: PLAN_BADGE[p.plan].text }}>
              {PLAN_BADGE[p.plan].icon} {PLAN_BADGE[p.plan].label}
            </div>
          )}

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className={`px-2.5 py-1 text-white text-[11px] font-bold rounded-md ${
              p.listing === 'rent' ? 'bg-ethio-primary' : 'bg-ethio-for-sale'
            }`}>
              {p.listing === 'rent' ? 'FOR RENT' : 'FOR SALE'}
            </span>
          </div>

          {p.verified && (
            <div className="absolute top-3 right-3 verified-badge p-1.5 rounded-md pulse-ring">
              <Check size={14} className="text-white" />
            </div>
          )}

          <button
            className={`absolute bottom-3 right-3 w-9 h-9 bg-white/95 backdrop-blur rounded-full flex items-center justify-center transition ${
              isSaved ? 'text-red-500' : 'text-ethio-muted hover:text-red-400'
            } ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
            aria-label={isSaved ? 'Remove from favorites' : 'Save property'}
            onClick={e => onSave(e, p.id)}
            disabled={isSaving}
          >
            <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </Link>

      <div className="property-card-body p-5">
        <Link to={`/property/${p.id}`}>
          <h3 className="font-display font-bold text-ethio-ink text-lg leading-snug mb-1.5 hover:text-ethio-primary transition line-clamp-1">
            {p.title}
          </h3>
        </Link>
        <div className="flex items-center gap-1 text-xs text-ethio-muted mb-3">
          <MapPin size={12} />
          <span className="capitalize">{p.loc?.replace(/-/g, ' ') || 'Ethiopia'}</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-ethio-muted pb-3 mb-3 border-b border-ethio-border">
          {p.beds > 0  && <span className="flex items-center gap-1.5"><Bed  size={14} className="text-ethio-primary" /> {p.beds} Beds</span>}
          {p.baths > 0 && <span className="flex items-center gap-1.5"><Bath size={14} className="text-ethio-primary" /> {p.baths} Baths</span>}
          {p.area > 0  && <span className="flex items-center gap-1.5"><Ruler size={14} className="text-ethio-primary" /> {p.area} m²</span>}
        </div>
        <div className="flex items-center justify-between">
          <div>
            <div className="font-display font-bold text-ethio-primary text-xl">{formatPrice(p.price, p.listing)}</div>
            <div className="text-[10px] text-ethio-muted">{p.listing === 'rent' ? 'negotiable' : 'title deed ready'}</div>
          </div>
          {p.agent && (
            <div className="text-right">
              <div className="text-[11px] font-semibold text-ethio-ink">{p.agent}</div>
              <div className="text-ethio-accent text-[10px]">★★★★★</div>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

export default function FeaturedListings() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [activeTab,  setActiveTab]  = useState('all')
  const [listings,   setListings]   = useState([])     // all normalised listings
  const [boostedIds, setBoostedIds] = useState(new Set()) // listing ids that have a payment
  const [savedIds,   setSavedIds]   = useState(new Set()) // listing ids the user has saved
  const [favMap,     setFavMap]     = useState({})     // listingId → favorite.id (for delete)
  const [loading,    setLoading]    = useState(true)
  const [savingId,   setSavingId]   = useState(null)   // listing id currently being toggled
  const trackRef = useRef(null)

  // ── Fetch listings, images, type/loc maps ────────────────────────────────
  // getPropertyImages uses plain fetch (AllowAny) so unauthenticated visitors
  // still see photos.
  useEffect(() => {
    let cancelled = false
    Promise.all([
      getListings(),
      getPropertyImages(),
      getPropertyTypes(),
      getLocations(),
    ])
      .then(([lData, iData, tData, locData]) => {
        if (cancelled) return
        const images  = Array.isArray(iData)   ? iData   : []
        const typeMap = Object.fromEntries((Array.isArray(tData)   ? tData   : []).map(t => [t.id, t.name]))
        const locMap  = Object.fromEntries((Array.isArray(locData) ? locData : []).map(l => [l.id, l.neighborhood || l.sub_city || '']))
        setListings(Array.isArray(lData) ? lData.map(l => normalise(l, images, typeMap, locMap)) : [])
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // ── Load payments to know which listings are boosted ─────────────────────
  // Only attempt this when authenticated — payments endpoint requires auth.
  useEffect(() => {
    if (!isAuthenticated) return
    getPayments()
      .then(data => {
        if (!Array.isArray(data)) return
        const ids = new Set(data.map(p => String(p.listing?.id ?? p.listing)))
        setBoostedIds(ids)
      })
      .catch(() => {})
  }, [isAuthenticated])

  // ── Load saved (favorites) for the current user ──────────────────────────
  const loadFavorites = useCallback(() => {
    if (!isAuthenticated) return
    getFavorites()
      .then(data => {
        if (!Array.isArray(data)) return
        const ids = new Set(data.map(f => String(f.property_listing?.id ?? f.property_listing)))
        setSavedIds(ids)
        const map = {}
        data.forEach(f => { map[String(f.property_listing?.id ?? f.property_listing)] = f.id })
        setFavMap(map)
      })
      .catch(() => {})
  }, [isAuthenticated])

  useEffect(() => { loadFavorites() }, [loadFavorites])

  // ── Toggle save / unsave ─────────────────────────────────────────────────
  const handleSave = async (e, listingId) => {
    e.preventDefault()
    e.stopPropagation()

    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    setSavingId(listingId)
    const lid = String(listingId)
    try {
      if (savedIds.has(lid)) {
        // Already saved — remove
        await removeFavorite(favMap[lid])
        setSavedIds(prev => { const n = new Set(prev); n.delete(lid); return n })
        setFavMap(prev => { const n = { ...prev }; delete n[lid]; return n })
      } else {
        // Not saved — add. Backend derives user from auth token.
        const fav = await addFavorite({ property_listing: listingId })
        setSavedIds(prev => new Set([...prev, lid]))
        setFavMap(prev => ({ ...prev, [lid]: fav.id }))
      }
    } catch (err) {
      console.error('[FeaturedListings] favorite toggle failed:', err?.response?.data ?? err?.message ?? err)
    } finally {
      setSavingId(null)
    }
  }

  // ── Carousel scroll ──────────────────────────────────────────────────────
  const slide = (dir) => {
    const track = trackRef.current
    if (!track) return
    const cardW = (track.querySelector('article')?.offsetWidth ?? 360) + 20
    track.scrollBy({ left: dir === 'left' ? -cardW : cardW, behavior: 'smooth' })
  }

  // ── Show all published listings in the featured carousel ────────────────
  // The boosted/standard split requires the Payment endpoint which is auth-only
  // and only returns the current user's own payments — so it cannot be used to
  // distinguish featured listings for public visitors.
  // Instead: show ALL published listings. Mark a listing as boosted if a
  // payment exists for it (only works when the user is logged in and is the
  // payer — for others we simply show no badge, which is correct).
  const published = listings.filter(p =>
    p.status === 'published' || p.status === 'active'
  )

  const filteredAll = published.filter(p =>
    activeTab === 'all' || p.listing === activeTab
  )

  // Within the filtered set, listings with a known payment get a premium badge
  const filteredBoosted  = filteredAll.filter(p => boostedIds.has(String(p.id)))
  const filteredStandard = filteredAll.filter(p => !boostedIds.has(String(p.id)))

  // ── Listing card ─────────────────────────────────────────────────────────
  // (defined at module level above — see ListingCard)

  return (
    <section id="properties" className="py-16 lg:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">

        {/* ── Section header ── */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-ethio-tint text-ethio-primary text-xs font-bold rounded-full mb-3 border border-ethio-primary/10">
              <Sparkles size={12} /> FEATURED PROPERTIES
            </div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink">
              Hand-picked premium{' '}
              <span className="gradient-text-primary">listings</span>
            </h2>
            <p className="text-ethio-muted mt-2 max-w-xl">
              Verified properties and sellers,transparent pricing — all in one place.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-end">
            <button onClick={() => slide('left')}
              className="w-10 h-10 rounded-full border border-ethio-border hover:border-ethio-primary hover:text-ethio-primary flex items-center justify-center transition"
              aria-label="Scroll left"><ChevronLeft size={16} /></button>
            <button onClick={() => slide('right')}
              className="w-10 h-10 rounded-full border border-ethio-border hover:border-ethio-primary hover:text-ethio-primary flex items-center justify-center transition"
              aria-label="Scroll right"><ChevronRight size={16} /></button>
            <Link to="/properties" className="ml-2 text-sm font-semibold text-ethio-primary flex items-center gap-1.5 hover:gap-2.5 transition-all">
              View all <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* ── Listing-type tabs ── */}
        <div className="flex items-center gap-2 mb-6">
          {[
            { key: 'all',  label: 'All Properties' },
            { key: 'rent', label: 'For Rent'        },
            { key: 'sale', label: 'For Sale'        },
          ].map(tab => (
            <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition ${
                activeTab === tab.key
                  ? 'bg-ethio-primary text-white shadow-soft'
                  : 'bg-white border border-ethio-border text-ethio-muted hover:border-ethio-primary hover:text-ethio-primary'
              }`}>
              {tab.label}
            </button>
          ))}
          <span className="ml-auto text-sm text-ethio-muted">
            {loading ? '…' : `${filteredAll.length} ${filteredAll.length === 1 ? 'property' : 'properties'}`}
          </span>
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div className="flex items-center justify-center py-16 gap-3">
            <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
            <span className="text-sm text-ethio-muted">Loading listings…</span>
          </div>
        )}

        {!loading && filteredAll.length === 0 && (
          <div className="text-center py-12">
            <p className="text-ethio-muted text-sm">No listings available yet.</p>
            <Link to="/properties" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ethio-primary hover:gap-2.5 transition-all">
              Browse all properties <ArrowRight size={15} />
            </Link>
          </div>
        )}

        {/* ── Featured carousel — all published listings ── */}
        {!loading && filteredAll.length > 0 && (
          <div className="overflow-x-auto no-scrollbar -mx-4 lg:-mx-6 px-4 lg:px-6">
            <div className="flex gap-5 pb-4" ref={trackRef}>
              {/* Boosted listings first (with badge), then standard */}
              {[...filteredBoosted, ...filteredStandard].map(p => (
                <ListingCard
                  key={p.id}
                  p={p}
                  showBadge={boostedIds.has(String(p.id))}
                  savedIds={savedIds}
                  savingId={savingId}
                  onSave={handleSave}
                />
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  )
}
