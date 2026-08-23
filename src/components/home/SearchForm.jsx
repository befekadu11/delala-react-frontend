import { useState, useEffect, useRef, useMemo } from 'react'
import { MapPin, Building2, Bed, Search, X, SlidersHorizontal, Home, KeyRound } from 'lucide-react'
import { getListings, getPropertyTypes, getLocations, getPropertyImages } from '../../services/propertyService.js'

// ── Normalise a raw listing into a filterable shape ───────────────────────────
function normalise(l, typeMap = {}, locMap = {}, images = []) {
  const prop = (typeof l.property === 'object' && l.property) ? l.property : {}
  const loc  = (typeof prop.location === 'object' && prop.location) ? prop.location : {}

  const typeName =
    prop.property_type?.name ||
    typeMap[prop.property_type?.id ?? prop.property_type] ||
    ''

  const locName =
    loc.neighborhood ||
    loc.sub_city ||
    locMap[prop.location?.id ?? prop.location]?.neighborhood ||
    locMap[prop.location?.id ?? prop.location]?.sub_city ||
    ''

  const locId  = String(prop.location?.id  ?? prop.location  ?? '')
  const typeId = String(prop.property_type?.id ?? prop.property_type ?? '')
  const propId = String(prop.id ?? l.property ?? '')

  // Find the primary image for this listing's property from the images array.
  // Fall back to l.primary_image?.image_url if the backend nests it directly.
  const myImages = images.filter(img =>
    String(img.property?.id ?? img.property) === propId
  )
  const primaryImg = myImages.find(img => img.is_primary) || myImages[0]
  const imgUrl = primaryImg?.image_url || l.primary_image?.image_url || ''

  return {
    ...l,
    listing:  l.listing_type || '',
    type:     typeName,
    typeId,
    loc:      locName,
    locId,
    city:     loc.city     || '',
    sub_city: loc.sub_city || '',
    beds:     prop.bedrooms  ?? 0,
    baths:    prop.bathrooms ?? 0,
    area:     prop.area_sqm  ?? 0,
    img:      imgUrl,
    agent:    prop.owner?.full_name || l.owner_name || '',
    verified: prop.owner?.phone_verified ?? l.is_verified ?? false,
    status:   l.status || '',
    price:    Number(l.price) || 0,
  }
}

export default function SearchForm({ onSearch }) {
  const [listingType,   setListingType]   = useState('all')
  const [locId,         setLocId]         = useState('all')
  const [typeId,        setTypeId]        = useState('all')
  const [beds,          setBeds]          = useState('any')
  const [sizeMin,       setSizeMin]       = useState(0)
  const [sizeMax,       setSizeMax]       = useState(700)
  const [allListings,   setAllListings]   = useState([])   // normalised
  const [propertyTypes, setPropertyTypes] = useState([])   // [{ id, name }]
  const [locations,     setLocations]     = useState([])   // [{ id, city, sub_city, neighborhood }]
  const [loading,       setLoading]       = useState(true)
  const [fetchError,    setFetchError]    = useState(false)
  const fetchedRef = useRef(false)

  // ── Fetch real data from backend ─────────────────────────────────────────
  useEffect(() => {
    if (fetchedRef.current) return
    fetchedRef.current = true
    setLoading(true)
    Promise.all([getListings(), getPropertyTypes(), getLocations(), getPropertyImages()])
      .then(([lData, tData, locData, imgData]) => {
        const types  = Array.isArray(tData)   ? tData   : []
        const locs   = Array.isArray(locData) ? locData : []
        const imgs   = Array.isArray(imgData) ? imgData : []
        const typeMap = Object.fromEntries(types.map(t => [String(t.id), t]))
        const locMap  = Object.fromEntries(locs.map(l  => [String(l.id), l]))
        setPropertyTypes(types)
        setLocations(locs)
        setAllListings(Array.isArray(lData) ? lData.map(l => normalise(l, typeMap, locMap, imgs)) : [])
      })
      .catch(() => setFetchError(true))
      .finally(() => setLoading(false))
  }, [])

  // ── Derive bedroom options from real data ─────────────────────────────────
  const bedroomOptions = useMemo(() => {
    const counts = [...new Set(allListings.map(l => l.beds).filter(b => b > 0))].sort((a, b) => a - b)
    return counts
  }, [allListings])

  // ── Derive size bounds from real data ─────────────────────────────────────
  const { realSizeMin, realSizeMax } = useMemo(() => {
    const areas = allListings.map(l => l.area).filter(a => a > 0)
    if (areas.length === 0) return { realSizeMin: 0, realSizeMax: 700 }
    return {
      realSizeMin: Math.floor(Math.min(...areas)),
      realSizeMax: Math.ceil(Math.max(...areas)),
    }
  }, [allListings])

  const sliderMin = 0
  const sliderMax = 700

  // Initialise range sliders once we know the real bounds
  const initialised = useRef(false)
  useEffect(() => {
    if (initialised.current || allListings.length === 0) return
    initialised.current = true
    setSizeMin(0)
    setSizeMax(sliderMax)
  }, [allListings])

  const minSqm = Math.min(sizeMin, sliderMax)
  const maxSqm = sizeMax >= sliderMax ? sliderMax : sizeMax

  // ── Re-run search on every filter change ─────────────────────────────────
  // Re-run search on filter changes ONLY after the user has explicitly
  // interacted (changed a filter or clicked Search). On initial data load
  // we never fire onSearch — the page must open at the hero, not scroll
  // straight to results.
  const hasInteracted = useRef(false)
  useEffect(() => {
    if (!hasInteracted.current) return
    if (allListings.length === 0 && !fetchError) return
    runSearch()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingType, locId, typeId, beds, sizeMin, sizeMax, allListings])

  useEffect(() => {
    if (fetchError || allListings.length === 0) return
    if (hasInteracted.current) return
    hasInteracted.current = true
    runSearch()
  }, [allListings, fetchError])

  // ── Core filter logic — all client-side (backend has no filter params) ───
  const runSearch = (e) => {
    e?.preventDefault()
    hasInteracted.current = true

    const results = allListings.filter(p => {
      // Only show published/active listings publicly
      if (p.status !== 'published' && p.status !== 'active') return false
      // Listing type (rent / sale)
      if (listingType !== 'all' && p.listing !== listingType) return false
      // Location — match by location id (exact row from backend)
      if (locId !== 'all' && p.locId !== locId) return false
      // Property type — match by type id (exact row from backend)
      if (typeId !== 'all' && p.typeId !== typeId) return false
      // Bedrooms
      if (beds !== 'any') {
        const b = parseInt(beds)
        if (b === 5 ? p.beds < 5 : p.beds !== b) return false
      }
      // Size range
      if (p.area > 0 && p.area < minSqm) return false
      if (p.area > 0 && p.area > maxSqm) return false
      return true
    })

    // Build human-readable summary
    const locLabel  = locId  === 'all' ? 'all locations'
      : (() => {
          const l = locations.find(x => String(x.id) === locId)
            return l ? (l.sub_city || l.city || locId) : locId
        })()
    const typeLabel = typeId === 'all' ? 'all types'
      : (propertyTypes.find(t => String(t.id) === typeId)?.name ?? typeId)

    const summary = [
      listingType !== 'all' ? (listingType === 'rent' ? 'For rent' : 'For sale') : '',
      typeLabel !== 'all types' ? typeLabel : '',
      `in ${locLabel}`,
      beds !== 'any' ? `${beds}+ beds` : '',
    ].filter(Boolean).join(' · ')

    onSearch({
      items:        results.slice(0, 6),
      summary,
      count:        results.length,
      activeFilters: [],
      location:     locLabel,
      type:         listingType,
    })
  }

  const handleReset = () => {
    setListingType('all'); setLocId('all'); setTypeId('all')
    setBeds('any'); setSizeMin(0); setSizeMax(700)
    onSearch(null)
  }

  const trackBg = `linear-gradient(90deg,
    #D6DEE3 0%, #D6DEE3 ${(sizeMin / sliderMax) * 100}%,
    #1B4F72 ${(sizeMin / sliderMax) * 100}%, #2E76A8 ${(sizeMax / sliderMax) * 100}%,
    #D6DEE3 ${(sizeMax / sliderMax) * 100}%, #D6DEE3 100%)`

  // ── Group locations for the dropdown: city → sub-city ─────────────────────
  const locationGroups = useMemo(() => {
    const groups = {}
    locations.forEach(l => {
      const city = l.city || 'Other'
      if (!groups[city]) groups[city] = []
      groups[city].push(l)
    })
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b))
  }, [locations])

  return (
    <div className="relative z-30 reveal">
      <form onSubmit={runSearch} className="search-form-shell bg-white rounded-3xl shadow-soft-lg p-3 lg:p-4 border border-ethio-border max-w-6xl mx-auto">

        {/* Listing type tabs */}
        <div className="search-type-tabs flex items-center gap-1.5 p-1.5 bg-ethio-surface rounded-2xl mb-4 w-fit" role="tablist" aria-label="Listing type">
          {[
            ['all', 'All', SlidersHorizontal],
            ['rent', 'For Rent', Home],
            ['sale', 'For Sale', KeyRound],
          ].map(([val, lbl, Icon]) => (
            <button key={val} type="button" role="tab"
              aria-selected={listingType === val}
              onClick={() => { hasInteracted.current = true; setListingType(val) }}
              className={`search-type-tab search-type-tab-${val} pill-tab inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-sm font-semibold rounded-xl transition ${
                listingType === val ? 'active' : 'text-ethio-muted hover:text-ethio-ink'
              }`}>
              <Icon size={15} strokeWidth={2.2} />
              {lbl}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">

          {/* Location — built from real /api/properties/locations/ data */}
          <div className="lg:col-span-3">
            <label htmlFor="search-location" className="block text-[11px] font-semibold text-ethio-muted uppercase tracking-wider mb-1.5 ml-1">
              Location
            </label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ethio-primary pointer-events-none" />
              <select
                id="search-location"
                value={locId}
                onChange={e => { hasInteracted.current = true; setLocId(e.target.value) }}
                disabled={loading}
                className="search-select w-full pl-10 pr-4 py-3.5 bg-ethio-surface border border-ethio-border rounded-xl text-sm font-medium text-ethio-ink focus:outline-none focus:ring-2 focus:ring-ethio-primary/30 focus:border-ethio-primary appearance-none disabled:opacity-60"
              >
                <option value="all">All Locations</option>
                {locationGroups.map(([city, locs]) => (
                  <optgroup key={city} label={city}>
                    {locs.map(l => (
                      <option key={l.id} value={String(l.id)}>
                        {l.sub_city || city}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          {/* Property Type — built from real /api/properties/property-types/ data */}
          <div className="lg:col-span-2">
            <label htmlFor="search-property-type" className="block text-[11px] font-semibold text-ethio-muted uppercase tracking-wider mb-1.5 ml-1">
              Property Type
            </label>
            <div className="relative">
              <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ethio-primary pointer-events-none" />
              <select
                id="search-property-type"
                value={typeId}
                onChange={e => { hasInteracted.current = true; setTypeId(e.target.value) }}
                disabled={loading}
                className="search-select w-full pl-10 pr-4 py-3.5 bg-ethio-surface border border-ethio-border rounded-xl text-sm font-medium text-ethio-ink focus:outline-none focus:ring-2 focus:ring-ethio-primary/30 focus:border-ethio-primary appearance-none disabled:opacity-60"
              >
                <option value="all">All Types</option>
                {propertyTypes.map(t => (
                  <option key={t.id} value={String(t.id)}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Bedrooms — derived from real listing data */}
          <div className="lg:col-span-2">
            <label htmlFor="search-beds" className="block text-[11px] font-semibold text-ethio-muted uppercase tracking-wider mb-1.5 ml-1">
              Bedrooms
            </label>
            <div className="relative">
              <Bed size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ethio-primary pointer-events-none" />
              <select
                id="search-beds"
                value={beds}
                onChange={e => { hasInteracted.current = true; setBeds(e.target.value) }}
                disabled={loading}
                className="search-select w-full pl-10 pr-4 py-3.5 bg-ethio-surface border border-ethio-border rounded-xl text-sm font-medium text-ethio-ink focus:outline-none focus:ring-2 focus:ring-ethio-primary/30 focus:border-ethio-primary appearance-none disabled:opacity-60"
              >
                <option value="any">Any</option>
                {/* Always offer 1–5+ even if no listings yet; also include any
                    unique values found in real data that aren't in that range */}
                {[1, 2, 3, 4, 5].map(n => (
                  <option key={n} value={String(n)}>
                    {n === 5 ? '5+' : n}
                  </option>
                ))}
                {bedroomOptions.filter(b => b > 5).map(b => (
                  <option key={b} value={String(b)}>{b}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Size Range — min/max derived from real listing area_sqm values */}
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-semibold text-ethio-muted uppercase tracking-wider mb-1.5 ml-1">
              Size Range (m²)
            </label>
            <div className="bg-ethio-surface border border-ethio-border rounded-xl px-3 py-3">
              <div className="flex items-center justify-between text-xs font-semibold text-ethio-ink mb-2">
                <span>{minSqm} m²</span>
                <span>to {maxSqm} m²</span>
              </div>
              <div className="relative h-6 flex items-center">
                <div className="price-track absolute inset-x-0 top-1/2 -translate-y-1/2" style={{ background: trackBg }} />
                <input type="range" min={sliderMin} max={sliderMax} step="10" value={sizeMin}
                  onChange={e => { hasInteracted.current = true; setSizeMin(Math.min(parseInt(e.target.value), sizeMax - 10)) }}
                  className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none z-10
                    [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none
                    [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full
                    [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-ethio-primary
                    [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:cursor-pointer" />
                <input type="range" min={sliderMin} max={sliderMax} step="10" value={sizeMax}
                  onChange={e => { hasInteracted.current = true; setSizeMax(Math.max(parseInt(e.target.value), sizeMin + 10)) }}
                  className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none z-20
                    [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none
                    [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full
                    [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-ethio-primary
                    [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:cursor-pointer" />
              </div>
            </div>
          </div>

          {/* Search button */}
          <div className="lg:col-span-2">
            <button type="submit" className="w-full h-[52px] bg-gradient-to-br from-ethio-primary to-ethio-primary-dark text-white font-semibold rounded-xl shadow-glow hover:shadow-soft-lg transition btn-shine flex items-center justify-center gap-2">
              <Search size={16} />
              <span>{loading ? 'Loading…' : 'Search'}</span>
            </button>
          </div>
        </div>

        {/* Controls bar */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-ethio-border">
          <span className="text-xs text-ethio-muted font-medium">
            {loading
              ? 'Loading listings…'
              : `${allListings.filter(p => p.status === 'published' || p.status === 'active').length} active listings`}
          </span>
          <button type="button" onClick={handleReset} className="ml-auto text-xs text-ethio-muted hover:text-ethio-primary font-semibold flex items-center gap-1 transition-all">
            <X size={12} /> Reset
          </button>
          <button type="button" className="text-xs text-ethio-primary font-semibold flex items-center gap-1 hover:gap-2 transition-all">
            More filters <SlidersHorizontal size={14} />
          </button>
        </div>

        {fetchError && (
          <p className="text-xs text-red-500 mt-2 text-center">
            Could not load listings. The server may be starting up — try again in 30 s.
          </p>
        )}
      </form>
    </div>
  )
}
