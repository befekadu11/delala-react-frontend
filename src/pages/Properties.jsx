import { useState, useEffect, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Building2, House, SearchX, SlidersHorizontal, Sparkles } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import PropertyCard from '../components/PropertyCard.jsx'
import { getListings, getPropertyImages, getPropertyTypes, getLocations, getFavorites } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Properties() {
  const { isAuthenticated } = useAuth()
  const [searchParams] = useSearchParams()
  const [activeTab,  setActiveTab]  = useState('sale')
  const [listings,   setListings]   = useState([])
  const [images,     setImages]     = useState([])
  const [typeMap,    setTypeMap]    = useState({})
  const [locMap,     setLocMap]     = useState({})
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  // favSet: Set of listing ids the user has favorited
  // favMap: listingId → favorite record id (for deletion)
  const [favSet,     setFavSet]     = useState(new Set())
  const [favMap,     setFavMap]     = useState({})

  const qParam      = searchParams.get('q')      || ''
  const typeParam   = searchParams.get('type')    || ''   // name-based (legacy)
  const typeIdParam = searchParams.get('typeId')  || ''   // id-based (from CategoryTiles)
  const locParam    = searchParams.get('locId')   || ''

  useEffect(() => {
    if (searchParams.get('listing') === 'rent') setActiveTab('rent')
  }, [searchParams])

  // Fetch all listings + images + the property-type/location reference
  // lists once on mount and again whenever the window regains focus.
  const fetchAll = useCallback(() => {
    setError('')
    Promise.all([getListings(), getPropertyImages(), getPropertyTypes(), getLocations()])
      .then(([lData, iData, tData, locData]) => {
        setListings(Array.isArray(lData) ? lData : [])
        setImages(Array.isArray(iData) ? iData : [])
        setTypeMap(Object.fromEntries((Array.isArray(tData) ? tData : []).map(t => [t.id, t.name])))
        setLocMap(Object.fromEntries((Array.isArray(locData) ? locData : []).map(l => [l.id, l.neighborhood || l.sub_city || ''])))
      })
      .catch(err => setError(parseDRFError(err)))
      .finally(() => setLoading(false))
  }, [])

  // Load favorites separately so an auth failure doesn't block the listing fetch
  const fetchFavs = useCallback(() => {
    if (!isAuthenticated) return
    getFavorites()
      .then(data => {
        if (!Array.isArray(data)) return
        const set = new Set(data.map(f => String(f.property_listing?.id ?? f.property_listing)))
        const map = {}
        data.forEach(f => { map[String(f.property_listing?.id ?? f.property_listing)] = f.id })
        setFavSet(set)
        setFavMap(map)
      })
      .catch(() => {}) // favorites failing should never block the listings view
  }, [isAuthenticated])

  useEffect(() => { setLoading(true); fetchAll() }, [fetchAll])
  useEffect(() => { fetchFavs() }, [fetchFavs])

  // Re-fetch both on window focus
  useRefetchOnFocus(fetchAll)
  useRefetchOnFocus(fetchFavs)

  // Rule 11: public browse must ONLY show published listings.
  // 'published' is the only valid public status per the business rules.
  // Backend listing status choices: 'draft' | 'published' | 'unpublished'.
  // Images live on the separate /api/properties/images/ endpoint — the
  // listings response never nests them (confirmed via Django admin).
  // property_type/location come back as bare FK IDs, not expanded objects —
  // typeMap/locMap resolve those IDs to their real name (see UserProfile.jsx
  // for the same pattern).
  const normalise = (l) => {
    const propId = l.property?.id ?? l.property
    const myImages = images.filter(img =>
      String(img.property) === String(propId) || String(img.property?.id) === String(propId)
    )
    const primaryImg = myImages.find(img => img.is_primary) || myImages[0]
    const normalised = {
      ...l,
      listing: l.listing_type || l.listing || '',
      type:    l.property?.property_type?.name || typeMap[l.property?.property_type] || typeMap[l.property?.property_type?.id] || l.property?.property_type || l.type || '',
      typeId:  String(l.property?.property_type?.id ?? l.property?.property_type ?? ''),
      loc:     l.property?.location?.neighborhood || l.property?.location?.sub_city || locMap[l.property?.location] || locMap[l.property?.location?.id] || l.loc || '',
      img:     primaryImg?.image_url || l.img || '',
      status:  l.status || '',
    }
    // Always build the display title from type + address — don't trust
    // whatever is stored in the backend's title field (see propertyLabel.js).
    normalised.title = propertyLabel(normalised)
    return normalised
  }

  const filtered = listings.map(normalise).filter(p => {
    if (p.status !== 'published' && p.status !== 'active') return false
    if (p.listing !== activeTab) return false
    // Filter by type id (from CategoryTiles) — exact match on the FK id
    if (typeIdParam && p.typeId !== typeIdParam) return false
    // Filter by type name (legacy ?type= param) — case-insensitive
    if (typeParam && p.type?.toLowerCase() !== typeParam.toLowerCase()) return false
    if (locParam) {
      // Filter by exact location id from the URL param (set by BrowseByCity cards)
      const propLocId = String(p.property?.location?.id ?? p.property?.location ?? '')
      if (propLocId !== locParam) return false
    }
    if (qParam) {
      const q = qParam.toLowerCase()
      if (!p.title?.toLowerCase().includes(q) && !p.loc?.toLowerCase().includes(q)) return false
    }
    return true
  })

  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f5fbff_0%,#ffffff_220px)]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-8 rounded-[28px] border border-sky-100 bg-white p-5 shadow-[0_20px_60px_-28px_rgba(19,78,130,0.22)] sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
                <Sparkles size={12} /> Explore homes
              </p>
              <h1 className="text-3xl font-black tracking-tight text-slate-900">Browse verified properties</h1>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <SlidersHorizontal size={16} className="text-sky-700" />
              <span>{filtered.length} listings</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {['sale', 'rent'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  activeTab === tab
                    ? 'bg-gradient-to-r from-[#01579B] to-[#0d8bd9] text-white shadow-lg shadow-sky-500/20'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700'
                }`}
              >
                {tab === 'sale' ? <Building2 size={15} /> : <House size={15} />}
                {tab === 'sale' ? 'For sale' : 'For rent'}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <span className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-[#01579B]/20 border-t-[#01579B]" />
            <p className="text-sm text-slate-500">Loading listings… (first load may take 30–60 s)</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-[24px] border border-red-100 bg-red-50 px-6 py-16 text-center">
            <p className="mb-2 text-base font-semibold text-red-600">Could not load listings</p>
            <p className="mb-5 text-sm text-red-700/80">{error}</p>
            <button onClick={() => window.location.reload()} className="rounded-full bg-[#01579B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:bg-[#013d6e]">
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="mb-6 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">
                <span className="text-[#01579B]">{filtered.length}</span>{' '}
                {filtered.length === 1 ? 'Property' : 'Properties'} found
              </h2>
            </div>

            {filtered.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map(p => (
                  <PropertyCard
                    key={p.id}
                    property={p}
                    isSaved={favSet.has(String(p.id))}
                    favId={favMap[String(p.id)] ?? null}
                    onSaveToggle={(listingId, nowSaved) => {
                      const lid = String(listingId)
                      setFavSet(prev => {
                        const next = new Set(prev)
                        nowSaved ? next.add(lid) : next.delete(lid)
                        return next
                      })
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[24px] border border-dashed border-slate-200 bg-white py-20 text-center text-slate-500">
                <SearchX size={36} className="mx-auto mb-4 text-slate-300" />
                <p className="text-lg font-semibold text-slate-700">No properties found</p>
                <p className="mt-1 text-sm">Try adjusting your search or filter.</p>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
