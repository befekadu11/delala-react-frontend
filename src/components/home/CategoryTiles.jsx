import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight,
  Building2, Home, TreePine, Layers, LayoutGrid, Star, Landmark,
} from 'lucide-react'
import { getPropertyTypes, getListings } from '../../services/propertyService.js'

function getIcon(name) {
  const n = (name || '').toLowerCase()
  if (n.includes('villa'))      return Building2
  if (n.includes('apartment'))  return Layers
  if (n.includes('compound'))   return Home
  if (n.includes('condo'))      return LayoutGrid
  if (n.includes('studio'))     return TreePine
  if (n.includes('penthouse'))  return Star
  if (n.includes('commercial')) return Landmark
  return Building2
}

const ACCENT_INDEX = 4

export default function CategoryTiles() {
  const navigate = useNavigate()
  const [cats,    setCats]    = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([getPropertyTypes(), getListings()])
      .then(([typesResult, listingsResult]) => {
        const types    = typesResult.status    === 'fulfilled' && Array.isArray(typesResult.value)    ? typesResult.value    : []
        const listings = listingsResult.status === 'fulfilled' && Array.isArray(listingsResult.value) ? listingsResult.value : []

        const countByType = {}
        listings.forEach(l => {
          const status = l.status || ''
          if (status !== 'published' && status !== 'active') return
          const prop   = typeof l.property === 'object' ? l.property : {}
          const typeId = String(prop.property_type?.id ?? prop.property_type ?? '')
          if (typeId) countByType[typeId] = (countByType[typeId] || 0) + 1
        })

        setCats(types.map(t => ({
          id:    String(t.id),
          name:  t.name,
          count: countByType[String(t.id)] || 0,
          icon:  getIcon(t.name),
        })))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <section className="pt-32 lg:pt-40 py-16 lg:py-20"
      style={{ background:'linear-gradient(180deg, #EBF5FB 0%, #F0F8FF 100%)' }}>
      <div className="max-w-7xl mx-auto px-4 lg:px-6 flex justify-center py-16">
        <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
      </div>
    </section>
  )

  return (
    <section className="pt-32 lg:pt-40 py-16 lg:py-20"
      style={{ background:'linear-gradient(180deg, #EBF5FB 0%, #F0F8FF 100%)' }}>
      <div className="max-w-7xl mx-auto px-4 lg:px-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10 reveal">
          <div>
            <div className="section-chip mb-3">
              <LayoutGrid size={11} /> BROWSE BY CATEGORY
            </div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
              Find what fits your{' '}
              <span className="gradient-text-primary">lifestyle</span>
            </h2>
          </div>
          <button
            onClick={() => navigate('/properties')}
            className="text-sm font-semibold text-ethio-primary flex items-center gap-1.5 hover:gap-2.5 transition-all duration-200 self-start md:self-end">
            View all categories <ArrowRight size={15} />
          </button>
        </div>

        {cats.length === 0 ? (
          <p className="text-center text-ethio-muted py-8 text-sm">No categories available yet.</p>
        ) : (
          <div className={`grid grid-cols-2 gap-4 ${
            cats.length <= 3  ? 'md:grid-cols-3' :
            cats.length === 4 ? 'md:grid-cols-4' :
                                'md:grid-cols-3 lg:grid-cols-6'
          }`}>
            {cats.map(({ id, name, count, icon: Icon }, idx) => {
              const accent = idx === Math.min(ACCENT_INDEX, cats.length - 1)
              return (
                <button key={id}
                  onClick={() => navigate(`/properties?typeId=${id}`)}
                  className={`group relative rounded-card-lg p-5 border text-left w-full overflow-hidden transition-all duration-300 reveal`}
                  style={{
                    transitionDelay:`${idx * 0.06}s`,
                    background: accent
                      ? 'linear-gradient(145deg, #01579B 0%, #013d6e 100%)'
                      : '#ffffff',
                    border: accent ? '1px solid transparent' : '1px solid #D6E8F7',
                    boxShadow: accent
                      ? '0 8px 24px -8px rgba(1,87,155,0.45), inset 0 1px 0 rgba(255,255,255,0.12)'
                      : '0 2px 10px rgba(1,87,155,0.06)',
                    color: accent ? '#fff' : '#0D1B2A',
                  }}
                  onMouseEnter={e => {
                    if (!accent) {
                      e.currentTarget.style.transform = 'translateY(-4px)'
                      e.currentTarget.style.boxShadow = '0 8px 24px -6px rgba(1,87,155,0.16)'
                      e.currentTarget.style.borderColor = 'rgba(41,182,246,0.3)'
                    } else {
                      e.currentTarget.style.transform = 'translateY(-4px)'
                    }
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    if (!accent) {
                      e.currentTarget.style.boxShadow = '0 2px 10px rgba(1,87,155,0.06)'
                      e.currentTarget.style.borderColor = '#D6E8F7'
                    }
                  }}>

                  {/* Background shimmer */}
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                    style={{ background: accent ? 'rgba(255,255,255,0.08)' : '#E3F2FD' }} />

                  <div className="relative">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 ${accent ? '' : 'icon-3d'}`}
                      style={accent ? {
                        background:'rgba(255,255,255,0.15)',
                        border:'1px solid rgba(255,255,255,0.2)',
                        boxShadow:'inset 0 1px 0 rgba(255,255,255,0.25)',
                      } : {}}>
                      <Icon size={24} style={{ color: accent ? '#ffffff' : '#01579B' }} />
                    </div>

                    <div className="font-display font-bold text-sm mb-0.5">{name}</div>
                    <div className="text-xs" style={{ color: accent ? 'rgba(255,255,255,0.65)' : '#78909C' }}>
                      {count > 0 ? `${count} listing${count !== 1 ? 's' : ''}` : 'No listings yet'}
                    </div>

                    <div className="mt-4 pt-3 flex items-center justify-between"
                      style={{ borderTop: accent ? '1px solid rgba(255,255,255,0.12)' : '1px solid #E3F2FD' }}>
                      <span className="text-[10px] font-semibold" style={{ color: accent ? '#54C5F8' : '#01579B' }}>
                        Explore
                      </span>
                      <ArrowUpRight size={14}
                        style={{ color: accent ? '#54C5F8' : '#01579B', transition:'transform 0.2s' }}
                        className="group-hover:rotate-45 transition-transform" />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
