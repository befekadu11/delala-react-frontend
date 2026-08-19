import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react'
import { getLocations, getListings } from '../../services/propertyService.js'

// ── One distinct image per Addis Ababa sub-city ───────────────────────────────
// Sub-city is the primary key; city-level map is a fallback for other cities.
const SUBCITY_IMAGES = {
  'Bole':             'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80',
  'Kirkos':           'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&q=80',
  'Yeka':             'https://images.unsplash.com/photo-1448630360428-65456885c650?w=600&q=80',
  'Arada':            'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=600&q=80',
  'Addis Ketema':     'https://images.unsplash.com/photo-1464082354059-27db6ce50048?w=600&q=80',
  'Akaki Kaliti':     'https://images.unsplash.com/photo-1504711331083-9c895941bf81?w=600&q=80',
  'Gullele':          'https://images.unsplash.com/photo-1465301055284-72b8b0a90c5e?w=600&q=80',
  'Lideta':           'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80',
  'Nifas Silk-Lafto': 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?w=600&q=80',
  'Lemi Kura':        'https://images.unsplash.com/photo-1502672023488-70e25813eb80?w=600&q=80',
}

// Fallback images for other Ethiopian cities
const CITY_IMAGES = {
  'Addis Ababa': 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?w=600&q=80',
  'Adama':       'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80',
  'Bahir Dar':   'https://images.unsplash.com/photo-1504711331083-9c895941bf81?w=600&q=80',
  'Hawassa':     'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=600&q=80',
  'Dire Dawa':   'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80',
  'Mekelle':     'https://images.unsplash.com/photo-1448630360428-65456885c650?w=600&q=80',
  'Gondar':      'https://images.unsplash.com/photo-1465301055284-72b8b0a90c5e?w=600&q=80',
  'Jimma':       'https://images.unsplash.com/photo-1464082354059-27db6ce50048?w=600&q=80',
}
const FALLBACK_IMG = 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&q=80'

function getImg(city, subCity) {
  if (subCity && SUBCITY_IMAGES[subCity]) return SUBCITY_IMAGES[subCity]
  if (city) {
    const key = Object.keys(CITY_IMAGES).find(k =>
      city.toLowerCase().includes(k.toLowerCase())
    )
    if (key) return CITY_IMAGES[key]
  }
  return FALLBACK_IMG
}

export default function BrowseBySubCity() {
  const [subCities, setSubCities] = useState([])
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    Promise.allSettled([getLocations(), getListings()])
      .then(([locsResult, listingsResult]) => {
        const locs     = locsResult.status     === 'fulfilled' && Array.isArray(locsResult.value)     ? locsResult.value     : []
        const listings = listingsResult.status === 'fulfilled' && Array.isArray(listingsResult.value) ? listingsResult.value : []

        if (locs.length === 0) return

        // Count active listings per location id
        const countByLoc = {}
        listings.forEach(l => {
          const status = l.status || ''
          if (status !== 'published' && status !== 'active') return
          const locId = String(l.property?.location?.id ?? l.property?.location ?? '')
          if (locId) countByLoc[locId] = (countByLoc[locId] || 0) + 1
        })

        // Deduplicate by sub_city within each city
        const seen = new Set()
        const rows = []
        locs.forEach(l => {
          const key = `${l.city}|${l.sub_city}`
          if (seen.has(key)) return
          seen.add(key)
          rows.push({
            id:       String(l.id),
            city:     l.city     || '',
            sub_city: l.sub_city || '',
            count:    countByLoc[String(l.id)] || 0,
          })
        })

        rows.sort((a, b) => b.count - a.count)
        setSubCities(rows.slice(0, 8))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="py-16 lg:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-ethio-tint text-ethio-primary text-xs font-bold rounded-full mb-3 border border-ethio-primary/10">
              <MapPin size={12} /> EXPLORE BY LOCATION
            </div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink">
              Browse by{' '}
              <span className="gradient-text-primary">sub-city</span>
            </h2>
            <p className="text-ethio-muted mt-2 text-sm">
              Find properties in your preferred neighbourhood.
            </p>
          </div>
          <Link
            to="/properties"
            className="text-sm font-semibold text-ethio-primary flex items-center gap-1.5 hover:gap-2.5 transition-all self-start md:self-end"
          >
            All listings <ArrowRight size={16} />
          </Link>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
          </div>
        ) : subCities.length === 0 ? (
          <p className="text-center text-ethio-muted py-12 text-sm">No locations available yet.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {subCities.map(sc => (
              <Link
                key={sc.id}
                to={`/properties?locId=${sc.id}`}
                className="premium-panel group relative rounded-2xl overflow-hidden h-48 card-3d block"
              >
                <img
                  src={getImg(sc.city, sc.sub_city)}
                  onError={e => { e.currentTarget.src = FALLBACK_IMG }}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  alt={sc.sub_city || sc.city}
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ethio-ink via-ethio-ink/40 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <div className="font-display font-bold text-lg leading-tight">
                    {sc.sub_city || sc.city}
                  </div>
                  <div className="text-xs text-white/80 mt-0.5">
                    {sc.city && sc.sub_city ? sc.city : ''}
                    {sc.count > 0 ? ` · ${sc.count} listing${sc.count !== 1 ? 's' : ''}` : ''}
                  </div>
                </div>
                <div className="absolute top-3 right-3 w-8 h-8 bg-white/20 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                  <ArrowUpRight size={16} className="text-white" />
                </div>
              </Link>
            ))}
          </div>
        )}

      </div>
    </section>
  )
}
