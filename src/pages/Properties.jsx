import { useState, useEffect, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  Building2, House, SearchX, SlidersHorizontal, Sparkles,
  MapPin, Home, ArrowLeft, RefreshCw
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import PropertyCard from '../components/PropertyCard.jsx'
import { getListings, getPropertyImages, getPropertyTypes, getLocations, getFavorites, filterOwnFavorites } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { getListingPlan } from '../utils/planHelper.js'
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Properties() {
  const { isAuthenticated, user } = useAuth()
  const [searchParams] = useSearchParams()
  const [activeTab,  setActiveTab]  = useState('sale')
  const [listings,   setListings]   = useState([])
  const [images,     setImages]     = useState([])
  const [typeMap,    setTypeMap]    = useState({})
  const [locMap,     setLocMap]     = useState({})
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  const [favSet,     setFavSet]     = useState(new Set())
  const [favMap,     setFavMap]     = useState({})

  const qParam      = searchParams.get('q')      || ''
  const typeParam   = searchParams.get('type')    || ''
  const typeIdParam = searchParams.get('typeId')  || ''
  const locParam    = searchParams.get('locId')   || ''

  useEffect(() => {
    if (searchParams.get('listing') === 'rent') setActiveTab('rent')
  }, [searchParams])

  const fetchAll = useCallback(() => {
    setError('')
    Promise.all([getListings(), getPropertyImages(), getPropertyTypes(), getLocations()])
      .then(([lData, iData, tData, locData]) => {
        setListings(Array.isArray(lData) ? lData : [])
        setImages(Array.isArray(iData) ? iData : [])
        setTypeMap(Object.fromEntries((Array.isArray(tData) ? tData : []).map(t => [t.id, t.name])))
        setLocMap(Object.fromEntries((Array.isArray(locData) ? locData : []).map(l => [l.id, l.sub_city || l.neighborhood || ''])))
      })
      .catch(err => setError(parseDRFError(err)))
      .finally(() => setLoading(false))
  }, [])

  const fetchFavs = useCallback(() => {
    if (!isAuthenticated || !user) return

    // Restore from cache immediately so hearts show on mount
    try {
      const cached = localStorage.getItem('ethiodelala_favorites')
      if (cached) {
        const { ids, map } = JSON.parse(cached)
        if (ids) setFavSet(new Set(ids))
        if (map) setFavMap(map)
      }
    } catch {}

    // Sync with backend
    getFavorites()
      .then(data => {
        const mine = filterOwnFavorites(data, user.id)
        const ids  = mine.map(f => String(f.property_listing?.id ?? f.property_listing))
        const map  = {}
        mine.forEach(f => { map[String(f.property_listing?.id ?? f.property_listing)] = f.id })
        setFavSet(new Set(ids))
        setFavMap(map)
        localStorage.setItem('ethiodelala_favorites', JSON.stringify({ ids, map }))
      })
      .catch(() => {})
  }, [isAuthenticated, user])

  useEffect(() => { setLoading(true); fetchAll() }, [fetchAll])
  useEffect(() => { fetchFavs() }, [fetchFavs])
  useRefetchOnFocus(fetchAll)
  useRefetchOnFocus(fetchFavs)

  const normalise = (l) => {
    const propId = l.property?.id ?? l.property
    const myImages = images.filter(img =>
      String(img.property) === String(propId) || String(img.property?.id) === String(propId)
    )
    const primaryImg = myImages.find(img => img.is_primary) || myImages[0]
    const plan = getListingPlan(l)
    const normalised = {
      ...l,
      listing: l.listing_type || l.listing || '',
      type:    l.property?.property_type?.name || typeMap[l.property?.property_type] || typeMap[l.property?.property_type?.id] || l.property?.property_type || l.type || '',
      typeId:  String(l.property?.property_type?.id ?? l.property?.property_type ?? ''),
      loc:     l.property?.location?.sub_city || l.property?.location?.neighborhood || locMap[l.property?.location] || locMap[l.property?.location?.id] || l.loc || '',
      img:     primaryImg?.image_url || l.img || '',
      status:  l.status || '',
      plan:    plan,
    }
    normalised.title = propertyLabel(normalised)
    return normalised
  }

  const filtered = listings.map(normalise).filter(p => {
    if (p.status !== 'published' && p.status !== 'active') return false
    if (p.listing !== activeTab) return false
    if (typeIdParam && p.typeId !== typeIdParam) return false
    if (typeParam && p.type?.toLowerCase() !== typeParam.toLowerCase()) return false
    if (locParam) {
      const propLocId = String(p.property?.location?.id ?? p.property?.location ?? '')
      if (propLocId !== locParam) return false
    }
    if (qParam) {
      const q = qParam.toLowerCase()
      if (!p.title?.toLowerCase().includes(q) && !p.loc?.toLowerCase().includes(q)) return false
    }
    return true
  })

  // Priority ranking: Premium Boosted (score 2) -> Boosted (score 1) -> Free (score 0)
  filtered.sort((a, b) => {
    const scoreA = a.plan === 'premium' ? 2 : a.plan === 'boost' ? 1 : 0
    const scoreB = b.plan === 'premium' ? 2 : b.plan === 'boost' ? 1 : 0
    return scoreB - scoreA
  })

  const TAB_CONFIG = [
    { key: 'sale', label: 'For Sale', icon: Building2 },
    { key: 'rent', label: 'For Rent', icon: House },
  ]

  return (
    <div className="min-h-screen" style={{ background:'linear-gradient(180deg, #F0F8FF 0%, #ffffff 200px)' }}>
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* Page header card */}
        <div className="rounded-card-2xl border border-ethio-border mb-8 overflow-hidden"
          style={{ background:'#ffffff', boxShadow:'0 4px 20px rgba(1,87,155,0.07), 0 1px 3px rgba(1,87,155,0.05)', padding:'24px 24px 20px' }}>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="section-chip mb-3">
                <Sparkles size={11} /> BROWSE PROPERTIES
              </div>
              <h1 className="text-2xl font-black tracking-tight text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
                Verified properties in Ethiopia
              </h1>
              <p className="text-sm text-ethio-muted mt-1">
                All listings are independently verified before going live.
              </p>
            </div>

            {/* Result count badge */}
            {!loading && !error && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border"
                style={{ background:'#F0F8FF', borderColor:'#D6E8F7', alignSelf:'flex-start' }}>
                <SlidersHorizontal size={15} style={{ color:'#01579B' }} />
                <span className="text-sm font-semibold" style={{ color:'#01579B' }}>
                  {filtered.length} listing{filtered.length !== 1 ? 's' : ''}
                </span>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {TAB_CONFIG.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setActiveTab(key)}
                className="inline-flex items-center gap-2 rounded-full text-sm font-semibold transition-all duration-200"
                style={activeTab === key ? {
                  padding:'9px 20px',
                  background:'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)',
                  color:'#ffffff',
                  boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)',
                  border:'none',
                } : {
                  padding:'9px 20px',
                  background:'#ffffff',
                  color:'#546E7A',
                  border:'1.5px solid #D6E8F7',
                }}
                onMouseEnter={e => { if (activeTab !== key) { e.currentTarget.style.borderColor='rgba(1,87,155,0.3)'; e.currentTarget.style.color='#01579B' } }}
                onMouseLeave={e => { if (activeTab !== key) { e.currentTarget.style.borderColor='#D6E8F7'; e.currentTarget.style.color='#546E7A' } }}>
                <Icon size={15} />
                {label}
              </button>
            ))}

            {/* Active filter chips */}
            {(qParam || typeParam || typeIdParam || locParam) && (
              <div className="ml-2 flex flex-wrap items-center gap-2">
                {qParam && (
                  <span className="badge badge-primary">
                    Search: "{qParam}"
                  </span>
                )}
                {(typeParam || typeIdParam) && (
                  <span className="badge badge-primary">
                    Type filter active
                  </span>
                )}
                {locParam && (
                  <span className="badge badge-primary flex items-center gap-1">
                    <MapPin size={10} /> Location filter
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center gap-4 py-28">
            <div className="relative">
              <span className="inline-block h-12 w-12 rounded-full border-4 border-ethio-primary/15 border-t-ethio-primary animate-spin" />
            </div>
            <p className="text-sm text-ethio-muted">Loading listings… first load may take 30–60 s</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-card-xl border border-red-100 text-center py-16 px-6"
            style={{ background:'#FEF2F2' }}>
            <div className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-4"
              style={{ background:'#FEE2E2' }}>
              <SearchX size={24} style={{ color:'#DC2626' }} />
            </div>
            <p className="text-base font-bold text-red-700 mb-2">Could not load listings</p>
            <p className="text-sm text-red-600/80 mb-6">{error}</p>
            <button onClick={() => { setLoading(true); fetchAll() }}
              className="inline-flex items-center gap-2 text-sm font-semibold text-white rounded-full px-5 py-2.5 transition-all hover:-translate-y-px"
              style={{ background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.4)' }}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {/* Results */}
        {!loading && !error && (
          <>
            <div className="flex items-center justify-between gap-3 mb-5">
              <h2 className="text-lg font-bold text-ethio-ink">
                <span style={{ color:'#01579B' }}>{filtered.length}</span>{' '}
                {filtered.length === 1 ? 'Property' : 'Properties'} found
              </h2>
              <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ethio-muted hover:text-ethio-primary transition-colors">
                <Home size={13} /> Back to Home
              </Link>
            </div>

            {filtered.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map(p => (
                  <PropertyCard
                    key={p.id}
                    property={p}
                    isSaved={favSet.has(String(p.id))}
                    favId={favMap[String(p.id)] ?? null}
                    onSaveToggle={(listingId, nowSaved, newFavId) => {
                      const lid = String(listingId)
                      setFavSet(prev => {
                        const next = new Set(prev)
                        nowSaved ? next.add(lid) : next.delete(lid)
                        const newMap = nowSaved && newFavId
                          ? { ...favMap, [lid]: newFavId }
                          : Object.fromEntries(Object.entries(favMap).filter(([k]) => k !== lid))
                        localStorage.setItem('ethiodelala_favorites', JSON.stringify({ ids: [...next], map: newMap }))
                        return next
                      })
                      if (nowSaved && newFavId) {
                        setFavMap(prev => ({ ...prev, [lid]: newFavId }))
                      } else if (!nowSaved) {
                        setFavMap(prev => { const n = { ...prev }; delete n[lid]; return n })
                      }
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-card-xl border border-dashed py-20 text-center"
                style={{ borderColor:'#D6E8F7', background:'#ffffff' }}>
                <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4"
                  style={{ background:'#E3F2FD' }}>
                  <SearchX size={28} style={{ color:'#01579B' }} />
                </div>
                <p className="text-lg font-bold text-ethio-ink mb-1">No properties found</p>
                <p className="text-sm text-ethio-muted mb-6">
                  {qParam ? `No results for "${qParam}".` : 'Try switching between For Sale and For Rent, or clearing filters.'}
                </p>
                <Link to="/properties"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-white rounded-full px-5 py-2.5 transition-all hover:-translate-y-px"
                  style={{ background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.4)' }}>
                  Clear filters
                </Link>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}