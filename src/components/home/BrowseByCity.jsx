import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, MapPin, Building2 } from 'lucide-react'
import { getLocations, getListings } from '../../services/propertyService.js'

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
    const key = Object.keys(CITY_IMAGES).find(k => city.toLowerCase().includes(k.toLowerCase()))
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

        const countByLoc = {}
        listings.forEach(l => {
          const status = l.status || ''
          if (status !== 'published' && status !== 'active') return
          const locId = String(l.property?.location?.id ?? l.property?.location ?? '')
          if (locId) countByLoc[locId] = (countByLoc[locId] || 0) + 1
        })

        const seen = new Set()
        const rows = []
        locs.forEach(l => {
          const key = `${l.city}|${l.sub_city}`
          if (seen.has(key)) return
          seen.add(key)
          rows.push({ id: String(l.id), city: l.city || '', sub_city: l.sub_city || '', count: countByLoc[String(l.id)] || 0 })
        })
        rows.sort((a, b) => b.count - a.count)
        setSubCities(rows.slice(0, 8))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="py-16 lg:py-20 relative overflow-hidden"
      style={{ background:'linear-gradient(180deg, #eef6fc 0%, #f8fbff 50%, #ffffff 100%)' }}>
      {/* Decorative orbs */}
      <div className="absolute top-1/2 right-0 w-72 h-72 rounded-full pointer-events-none"
        style={{ background:'radial-gradient(circle, rgba(41,182,246,0.07) 0%, transparent 70%)', transform:'translate(40%,-50%)' }} />
      <div className="max-w-7xl mx-auto px-4 lg:px-6 relative">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10 reveal">
          <div>
            <div className="section-chip mb-3">
              <MapPin size={11} /> EXPLORE BY LOCATION
            </div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
              Browse by{' '}
              <span className="gradient-text-primary">sub-city</span>
            </h2>
            <p className="text-ethio-muted mt-2 text-sm">
              Find properties in your preferred neighbourhood.
            </p>
          </div>
          <Link to="/properties"
            className="text-sm font-semibold text-ethio-primary flex items-center gap-1.5 hover:gap-2.5 transition-all duration-200 self-start md:self-end">
            All listings <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
          </div>
        ) : subCities.length === 0 ? (
          <div className="text-center py-16">
            <Building2 size={40} className="mx-auto mb-3 text-ethio-muted/40" />
            <p className="text-sm text-ethio-muted">No locations available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {subCities.map((sc, i) => (
              <Link key={sc.id} to={`/properties?locId=${sc.id}`}
                className="city-card group relative overflow-hidden block reveal"
                style={{
                  height: 220,
                  borderRadius: 22,
                  boxShadow: '0 4px 16px rgba(1,87,155,0.1)',
                  transitionDelay: `${i * 0.06}s`,
                  transition: 'transform 350ms cubic-bezier(0.23,1,0.32,1), box-shadow 350ms cubic-bezier(0.23,1,0.32,1)',
                  textDecoration: 'none',
                  display: 'block',
                  overflow: 'hidden',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-6px) scale(1.02)'
                  e.currentTarget.style.boxShadow = '0 20px 48px -10px rgba(1,87,155,0.28), 0 8px 20px -6px rgba(1,87,155,0.15)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)'
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(1,87,155,0.1)'
                }}>

                {/* Image — zoom on card hover via CSS group */}
                <img
                  src={getImg(sc.city, sc.sub_city)}
                  onError={e => { e.currentTarget.src = FALLBACK_IMG }}
                  className="w-full h-full object-cover"
                  style={{
                    transition: 'transform 600ms cubic-bezier(0.23,1,0.32,1)',
                    transform: 'scale(1.04)',
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.12)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1.04)'}
                  alt={sc.sub_city || sc.city}
                  loading="lazy"
                />

                {/* Base gradient overlay */}
                <div className="absolute inset-0 pointer-events-none"
                  style={{ background: 'linear-gradient(to top, rgba(13,27,42,0.88) 0%, rgba(13,27,42,0.3) 55%, rgba(13,27,42,0.05) 100%)' }} />

                {/* Hover tint overlay — fades in */}
                <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-350"
                  style={{ background: 'linear-gradient(135deg, rgba(1,87,155,0.25) 0%, rgba(41,182,246,0.15) 100%)' }} />

                {/* Count badge */}
                {sc.count > 0 && (
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold"
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      backdropFilter: 'blur(8px)',
                      WebkitBackdropFilter: 'blur(8px)',
                      border: '1px solid rgba(255,255,255,0.25)',
                      color: '#ffffff',
                    }}>
                    {sc.count} listing{sc.count !== 1 ? 's' : ''}
                  </div>
                )}

                {/* Arrow button — subtle at rest, full on hover */}
                <div className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300"
                  style={{
                    background: 'rgba(255,255,255,0.15)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    opacity: 0.5,
                  }}
                  /* Can't use Tailwind group-hover here since inline style — use the parent onMouse instead */
                  ref={el => {
                    if (!el) return
                    const card = el.closest('a')
                    if (!card) return
                    const show = () => { el.style.opacity = '1'; el.style.transform = 'scale(1.1)' }
                    const hide = () => { el.style.opacity = '0.5'; el.style.transform = 'scale(1)' }
                    card.addEventListener('mouseenter', show)
                    card.addEventListener('mouseleave', hide)
                  }}>
                  <ArrowUpRight size={14} style={{ color: '#ffffff' }} />
                </div>

                {/* Text */}
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <div className="font-display font-bold text-lg leading-tight"
                    style={{ textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
                    {sc.sub_city || sc.city}
                  </div>
                  {sc.city && sc.sub_city && (
                    <div className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      {sc.city}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

      </div>
    </section>
  )
}
