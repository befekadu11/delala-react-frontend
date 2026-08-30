import { useRef, useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles, ChevronLeft, ChevronRight, ArrowRight,
  MapPin, Bed, Bath, Ruler, Heart, Check,
} from 'lucide-react'
import { getListings, getPropertyImages, getPropertyTypes, getLocations,
         addFavorite, removeFavorite, getFavorites, filterOwnFavorites, getPayments } from '../../services/propertyService.js'
import { formatPrice } from '../../data/properties.js'
import { propertyLabel } from '../../utils/propertyLabel.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { getListingPlan, isPremiumBoosted } from '../../utils/planHelper.js'
import PremiumBadge from '../PremiumBadge.jsx'

// ── Normalise a listing into display shape ────────────────────────────────────
function normalise(l, images, typeMap = {}, locMap = {}, payments = []) {
  const prop   = (typeof l.property === 'object' && l.property) ? l.property : {}
  const loc    = (typeof prop.location === 'object' && prop.location) ? prop.location : {}
  const propId = prop.id ?? l.property

  const myImages = (images || []).filter(img =>
    String(img.property) === String(propId) ||
    String(img.property?.id) === String(propId)
  )
  const primaryImg = myImages.find(img => img.is_primary) || myImages[0]

  const plan = getListingPlan(l, payments)

  const normalised = {
    ...l,
    listing:    l.listing_type || '',
    type:       prop.property_type?.name
                  || typeMap[prop.property_type?.id ?? prop.property_type]
                  || String(prop.property_type || '') || '',
    loc:        loc.sub_city || loc.neighborhood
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
    plan:       plan,
    boosted:    plan === 'boost' || plan === 'premium',
  }
  normalised.title = propertyLabel(normalised)
  return normalised
}

// ── Listing card (defined at module level — never remount on parent re-render) ─
function ListingCard({ p, savedIds, savingId, onSave }) {
  const isSaved  = savedIds.has(String(p.id))
  const isSaving = savingId === p.id

  return (
    <article className="property-card flex-shrink-0"
      style={{ minWidth:320, width:340 }}>
      <Link to={`/property/${p.id}`} className="block">
        <div className="relative overflow-hidden" style={{ height:220, background:'#E3F2FD' }}>
          {p.img
            ? <img src={p.img} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt={p.title} loading="lazy" />
            : <div className="w-full h-full bg-ethio-tint flex items-center justify-center text-ethio-muted text-sm">No photo</div>}

          {/* Gradient overlay */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background:'linear-gradient(to top, rgba(13,27,42,0.25) 0%, transparent 60%)' }} />

          {/* Badges container */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10 flex-wrap">
            <span className="badge" style={{
              background: p.listing === 'rent' ? '#01579B' : '#E07A3E',
              color:'#fff',
              boxShadow: p.listing === 'rent' ? '0 2px 8px rgba(1,87,155,0.4)' : '0 2px 8px rgba(224,122,62,0.4)',
            }}>
              {p.listing === 'rent' ? 'For Rent' : 'For Sale'}
            </span>
            <PremiumBadge property={p} plan={p.plan} />
          </div>

          {/* Verified badge */}
          {p.verified && (
            <div className="absolute top-3 right-11 verified-badge p-1.5 rounded-xl">
              <Check size={12} className="text-white" />
            </div>
          )}

          {/* Heart button */}
          <button
            style={{
              position:'absolute', bottom:12, right:12,
              width:36, height:36, borderRadius:'50%',
              background:'rgba(255,255,255,0.94)',
              border:'none', cursor: isSaving ? 'not-allowed' : 'pointer',
              display:'flex', alignItems:'center', justifyContent:'center',
              boxShadow:'0 2px 8px rgba(0,0,0,0.15)',
              opacity: isSaving ? 0.5 : 1,
              transition:'transform 0.15s, opacity 0.15s',
              backdropFilter:'none', WebkitBackdropFilter:'none',
              zIndex:5,
            }}
            onMouseEnter={e => { if (!isSaving) e.currentTarget.style.transform='scale(1.1)' }}
            onMouseLeave={e => e.currentTarget.style.transform='scale(1)'}
            aria-label={isSaved ? 'Remove from favorites' : 'Save property'}
            onClick={e => onSave(e, p.id)}
            disabled={isSaving}>
            <Heart size={15} fill={isSaved ? '#EF4444' : 'none'} stroke={isSaved ? '#EF4444' : '#94A3B8'} strokeWidth={2} />
          </button>
        </div>
      </Link>

      <div className="property-card-body">
        <Link to={`/property/${p.id}`}>
          <h3 className="font-display font-bold text-ethio-ink text-base leading-snug mb-1.5 hover:text-ethio-primary transition line-clamp-2"
            style={{ letterSpacing:'-0.01em' }}>
            {p.title}
          </h3>
        </Link>
        <div className="flex items-center gap-1 text-xs text-ethio-muted mb-3">
          <MapPin size={12} style={{ color:'#01579B', flexShrink:0 }} />
          <span className="capitalize truncate">{p.loc?.replace(/-/g, ' ') || 'Ethiopia'}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-ethio-muted pb-3 mb-3"
          style={{ borderBottom:'1px solid #E3F2FD' }}>
          {p.beds > 0  && <span className="flex items-center gap-1"><Bed  size={13} style={{ color:'#01579B' }} /> {p.beds} Beds</span>}
          {p.baths > 0 && <span className="flex items-center gap-1"><Bath size={13} style={{ color:'#01579B' }} /> {p.baths} Baths</span>}
          {p.area > 0  && <span className="flex items-center gap-1"><Ruler size={13} style={{ color:'#01579B' }} /> {p.area} m²</span>}
        </div>
        <div className="flex items-end justify-between">
          <div>
            <div className="font-display font-bold text-ethio-primary text-xl leading-none">{formatPrice(p.price, p.listing)}</div>
            <div className="text-[10px] text-ethio-muted mt-0.5">{p.listing === 'rent' ? 'per month · negotiable' : 'title deed ready'}</div>
          </div>
          {p.agent && (
            <div className="text-right">
              <div className="text-[11px] font-semibold text-ethio-ink truncate max-w-[100px]">{p.agent}</div>
              <div className="text-[10px] mt-0.5" style={{ color:'#29B6F6' }}>★★★★★</div>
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
        const locMap  = Object.fromEntries((Array.isArray(locData) ? locData : []).map(l => [l.id, l.sub_city || l.neighborhood || '']))
        setListings(Array.isArray(lData) ? lData.map(l => normalise(l, images, typeMap, locMap)) : [])
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // ── Load payments to know which listings are boosted ─────────────────────
  useEffect(() => {
    if (!isAuthenticated) return
    getPayments()
      .then(data => {
        if (!Array.isArray(data)) return
        const ids = new Set(data.map(p => String(p.listing?.id ?? p.listing)))
        setBoostedIds(ids)
        setListings(prev => prev.map(l => {
          const plan = getListingPlan(l, data)
          return { ...l, plan, boosted: plan === 'boost' || plan === 'premium' }
        }))
      })
      .catch(() => {})
  }, [isAuthenticated])

  // ── Load saved (favorites) for the current user ──────────────────────────
  const loadFavorites = useCallback(() => {
    if (!isAuthenticated || !user) return

    // Restore from localStorage immediately so hearts show correct state on mount
    try {
      const cached = localStorage.getItem('ethiodelala_favorites')
      if (cached) {
        const { ids, map } = JSON.parse(cached)
        if (ids) setSavedIds(new Set(ids))
        if (map) setFavMap(map)
      }
    } catch {}

    // Then sync with backend in background
    getFavorites()
      .then(data => {
        const mine = filterOwnFavorites(data, user.id)
        const ids  = mine.map(f => String(f.property_listing?.id ?? f.property_listing))
        const map  = {}
        mine.forEach(f => { map[String(f.property_listing?.id ?? f.property_listing)] = f.id })
        setSavedIds(new Set(ids))
        setFavMap(map)
        // Persist so next mount is instant
        localStorage.setItem('ethiodelala_favorites', JSON.stringify({ ids, map }))
      })
      .catch(() => {})
  }, [isAuthenticated, user])

  useEffect(() => { loadFavorites() }, [loadFavorites])

  // ── Toggle save / unsave ─────────────────────────────────────────────────
  const handleSave = async (e, listingId) => {
    e.preventDefault()
    e.stopPropagation()

    if (!isAuthenticated) { navigate('/login'); return }

    setSavingId(listingId)
    const lid = String(listingId)

    try {
      if (savedIds.has(lid)) {
        await removeFavorite(favMap[lid])
        const newIds = new Set(savedIds); newIds.delete(lid)
        const newMap = { ...favMap };     delete newMap[lid]
        setSavedIds(newIds)
        setFavMap(newMap)
        localStorage.setItem('ethiodelala_favorites', JSON.stringify({ ids: [...newIds], map: newMap }))
      } else {
        const fav    = await addFavorite({ property_listing: listingId, user: user?.id })
        const newIds = new Set([...savedIds, lid])
        const newMap = { ...favMap, [lid]: fav.id }
        setSavedIds(newIds)
        setFavMap(newMap)
        localStorage.setItem('ethiodelala_favorites', JSON.stringify({ ids: [...newIds], map: newMap }))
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

  // ── Only Boosted and Premium Boosted listings appear in Featured Carousel ──
  // Free listings are shown in /properties and search results, not in featured spotlight.
  const published = listings.filter(p =>
    p.status === 'published' || p.status === 'active'
  )

  // Sort: Premium first → Boost next → Free last
  const PLAN_RANK = { premium: 0, boost: 1, free: 2 }
  const allSorted = [...published].sort((a, b) =>
    (PLAN_RANK[a.plan] ?? 2) - (PLAN_RANK[b.plan] ?? 2)
  )

  const filteredFeatured = allSorted.filter(p =>
    activeTab === 'all' || p.listing === activeTab
  )

  return (
    <section id="properties" className="py-16 lg:py-24 relative overflow-hidden"
      style={{ background:'linear-gradient(180deg, #ffffff 0%, #f5faff 60%, #eef6fc 100%)' }}>
      {/* Subtle decorative orbs */}
      <div className="absolute top-0 right-0 w-96 h-96 rounded-full pointer-events-none"
        style={{ background:'radial-gradient(circle, rgba(41,182,246,0.06) 0%, transparent 70%)', transform:'translate(30%,-30%)' }} />
      <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full pointer-events-none"
        style={{ background:'radial-gradient(circle, rgba(1,87,155,0.05) 0%, transparent 70%)', transform:'translate(-30%,30%)' }} />
      <div className="max-w-7xl mx-auto px-4 lg:px-6 relative">
        {/* ── Section header ── */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8 reveal">
          <div>
            <div className="section-chip mb-3">
              <Sparkles size={11} /> FEATURED PROPERTIES
            </div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
              Hand-picked premium{' '}
              <span className="gradient-text-primary">listings</span>
            </h2>
            <p className="text-ethio-muted mt-2 max-w-xl text-sm">
              Verified properties across addis ababa — premium and boosted listings appear first.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-end">
            <button onClick={() => slide('left')}
              className="flex items-center justify-center rounded-full border transition-all duration-200 hover:-translate-y-px"
              style={{ width:38, height:38, borderColor:'#D6E8F7', color:'#546E7A', background:'#fff',
                boxShadow:'0 2px 8px -2px rgba(1,87,155,0.10)' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(1,87,155,0.35)'; e.currentTarget.style.color='#01579B'; e.currentTarget.style.boxShadow='0 4px 14px -4px rgba(1,87,155,0.20)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='#D6E8F7'; e.currentTarget.style.color='#546E7A'; e.currentTarget.style.boxShadow='0 2px 8px -2px rgba(1,87,155,0.10)' }}
              aria-label="Scroll left"><ChevronLeft size={15} /></button>
            <button onClick={() => slide('right')}
              className="flex items-center justify-center rounded-full border transition-all duration-200 hover:-translate-y-px"
              style={{ width:38, height:38, borderColor:'#D6E8F7', color:'#546E7A', background:'#fff',
                boxShadow:'0 2px 8px -2px rgba(1,87,155,0.10)' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(1,87,155,0.35)'; e.currentTarget.style.color='#01579B'; e.currentTarget.style.boxShadow='0 4px 14px -4px rgba(1,87,155,0.20)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='#D6E8F7'; e.currentTarget.style.color='#546E7A'; e.currentTarget.style.boxShadow='0 2px 8px -2px rgba(1,87,155,0.10)' }}
              aria-label="Scroll right"><ChevronRight size={15} /></button>
            <Link to="/properties" className="ml-2 text-sm font-semibold text-ethio-primary flex items-center gap-1.5 hover:gap-2.5 transition-all duration-200">
              View all <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        {/* ── Listing-type tabs ── */}
        <div className="flex items-center gap-2 mb-6">
          {[
            { key: 'all',  label: 'All Featured' },
            { key: 'rent', label: 'For Rent'     },
            { key: 'sale', label: 'For Sale'     },
          ].map(tab => (
            <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)}
              className="px-4 py-2 text-sm font-semibold rounded-full transition-all duration-200"
              style={activeTab === tab.key ? {
                background:'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)',
                color:'#fff',
                boxShadow:'0 4px 12px -4px rgba(1,87,155,0.45)',
              } : {
                background:'#fff',
                color:'#546E7A',
                border:'1.5px solid #D6E8F7',
              }}
              onMouseEnter={e => { if (activeTab !== tab.key) { e.currentTarget.style.borderColor='rgba(1,87,155,0.3)'; e.currentTarget.style.color='#01579B' } }}
              onMouseLeave={e => { if (activeTab !== tab.key) { e.currentTarget.style.borderColor='#D6E8F7'; e.currentTarget.style.color='#546E7A' } }}>
              {tab.label}
            </button>
          ))}
          <span className="ml-auto text-sm text-ethio-muted">
            {loading ? '…' : `${filteredFeatured.length} ${filteredFeatured.length === 1 ? 'featured property' : 'featured properties'}`}
          </span>
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div className="flex items-center justify-center py-16 gap-3">
            <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
            <span className="text-sm text-ethio-muted">Loading featured listings…</span>
          </div>
        )}

        {!loading && filteredFeatured.length === 0 && (
          <div className="text-center py-12 border border-dashed border-sky-100 rounded-3xl bg-sky-50/30">
            <p className="text-ethio-muted text-sm">No listings available in this category right now.</p>
            <Link to="/properties" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ethio-primary hover:gap-2.5 transition-all">
              Browse all marketplace properties <ArrowRight size={15} />
            </Link>
          </div>
        )}

        {/* ── Featured carousel — boosted & premium listings only ── */}
        {!loading && filteredFeatured.length > 0 && (
          <div className="overflow-x-auto no-scrollbar -mx-4 lg:-mx-6 px-4 lg:px-6">
            <div className="flex gap-6 pb-5 scroll-track" ref={trackRef}>
              {filteredFeatured.map(p => (
                <ListingCard
                  key={p.id}
                  p={p}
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