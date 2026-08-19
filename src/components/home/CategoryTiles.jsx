import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight,
  Building2, Home, TreePine, Layers, LayoutGrid, Star,
} from 'lucide-react'
import { getPropertyTypes, getListings } from '../../services/propertyService.js'

// ── Icon assigned per property type name (case-insensitive) ──────────────────
function getIcon(name) {
  const n = (name || '').toLowerCase()
  if (n.includes('villa'))     return Building2
  if (n.includes('apartment')) return Layers
  if (n.includes('compound'))  return Home
  if (n.includes('condo'))     return LayoutGrid
  if (n.includes('studio'))    return TreePine
  if (n.includes('penthouse')) return Star
  return Building2
}

// The last tile gets the accent (dark-blue) style
const ACCENT_INDEX = 4

export default function CategoryTiles() {
  const navigate = useNavigate()
  const [cats,    setCats]    = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch both in parallel — listings failure just means counts stay at 0
    Promise.allSettled([getPropertyTypes(), getListings()])
      .then(([typesResult, listingsResult]) => {
        const types    = typesResult.status    === 'fulfilled' && Array.isArray(typesResult.value)    ? typesResult.value    : []
        const listings = listingsResult.status === 'fulfilled' && Array.isArray(listingsResult.value) ? listingsResult.value : []

        // Count published/active listings per property type id
        const countByType = {}
        listings.forEach(l => {
          const status = l.status || ''
          if (status !== 'published' && status !== 'active') return
          const prop   = typeof l.property === 'object' ? l.property : {}
          const typeId = String(prop.property_type?.id ?? prop.property_type ?? '')
          if (typeId) countByType[typeId] = (countByType[typeId] || 0) + 1
        })

        const rows = types.map(t => ({
          id:    String(t.id),
          name:  t.name,
          count: countByType[String(t.id)] || 0,
          icon:  getIcon(t.name),
        }))

        setCats(rows)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <section className="pt-32 lg:pt-40 py-16 lg:py-20 mesh-gradient-mint">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 flex justify-center py-16">
        <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
      </div>
    </section>
  )

  return (
    <section className="pt-32 lg:pt-40 py-16 lg:py-20 mesh-gradient-mint">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10 reveal">
          <div>
            <div className="inline-block px-3 py-1 bg-white text-ethio-primary text-xs font-bold rounded-full mb-3 border border-ethio-primary/10">
              BROWSE BY CATEGORY
            </div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink">
              Find what fits your{' '}
              <span className="gradient-text-primary">lifestyle</span>
            </h2>
          </div>
          <button
            onClick={() => navigate('/properties')}
            className="text-sm font-semibold text-ethio-primary flex items-center gap-1.5 hover:gap-2.5 transition-all self-start md:self-end"
          >
            View all categories <ArrowRight size={16} />
          </button>
        </div>

        {/* Tiles — one per real property type */}
        {cats.length === 0 ? (
          <p className="text-center text-ethio-muted py-8 text-sm">No categories available yet.</p>
        ) : (
          <div className={`grid grid-cols-2 gap-4 ${
            cats.length <= 3
              ? 'md:grid-cols-3'
              : cats.length === 4
                ? 'md:grid-cols-4'
                : 'md:grid-cols-3 lg:grid-cols-6'
          }`}>
            {cats.map(({ id, name, count, icon: Icon }, idx) => {
              const accent = idx === Math.min(ACCENT_INDEX, cats.length - 1)
              return (
                <button
                  key={id}
                  onClick={() => navigate(`/properties?typeId=${id}`)}
                  className={`premium-panel group relative rounded-2xl p-6 border transition card-3d overflow-hidden text-left w-full ${
                    accent
                      ? 'bg-gradient-to-br from-ethio-primary to-ethio-primary-dark text-white border-ethio-primary'
                      : 'bg-white border-ethio-border hover:border-ethio-primary/30'
                  }`}
                >
                  <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-0 group-hover:opacity-100 transition-opacity ${accent ? 'bg-white/10' : 'bg-ethio-tint'}`} />
                  <div className="relative">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform ${accent ? 'icon-3d-accent' : 'icon-3d'}`}>
                      <Icon size={28} className={accent ? 'text-white' : 'text-ethio-primary'} />
                    </div>
                    <div className={`font-display font-bold ${accent ? 'text-white' : 'text-ethio-ink'}`}>
                      {name}
                    </div>
                    <div className={`text-xs mt-0.5 ${accent ? 'text-white/70' : 'text-ethio-muted'}`}>
                      {count > 0 ? `${count} listing${count !== 1 ? 's' : ''}` : 'No listings yet'}
                    </div>
                    <div className={`mt-3 pt-3 flex items-center justify-between ${accent ? 'border-t border-white/10' : 'border-t border-ethio-border'}`}>
                      <span className={`text-[11px] font-semibold ${accent ? 'text-ethio-accent' : 'text-ethio-primary'}`}>
                        Explore
                      </span>
                      <ArrowUpRight
                        size={16}
                        className={`${accent ? 'text-ethio-accent' : 'text-ethio-primary'} group-hover:rotate-45 transition-transform`}
                      />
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
