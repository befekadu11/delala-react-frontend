import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Bookmark, X, ArrowRight, Bed, User, SearchX, Check, MapPin } from 'lucide-react'
import { formatPrice } from '../../data/properties.js'
import { propertyLabel } from '../../utils/propertyLabel.js'
import PremiumBadge from '../PremiumBadge.jsx'

export default function SearchResults({ results, onClose }) {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)
  if (!results) return null

  const handleSave = () => {
    try {
      const searches = JSON.parse(localStorage.getItem('ethiodelala_saved_searches') || '[]')
      const entry = { summary: results.summary, count: results.count, savedAt: new Date().toISOString() }
      localStorage.setItem('ethiodelala_saved_searches', JSON.stringify([entry, ...searches].slice(0, 10)))
    } catch {}
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }

  return (
    <section className="pt-12 pb-12" style={{ background:'#F5FAFF' }}>
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <div className="rounded-card-2xl border border-ethio-border overflow-hidden"
          style={{ background:'#ffffff', boxShadow:'0 4px 20px rgba(1,87,155,0.07), 0 12px 40px -12px rgba(1,87,155,0.1)' }}>

          {/* Header */}
          <div className="px-6 py-5 border-b border-ethio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ background:'linear-gradient(135deg, #F0F8FF 0%, #ffffff 100%)' }}>
            <div>
              <div className="flex items-center gap-2 text-xs text-ethio-primary font-bold mb-1 uppercase tracking-wide">
                <CheckCircle2 size={13} />
                {results.count > 0 ? 'SEARCH COMPLETE' : 'NO EXACT MATCHES'}
              </div>
              <h3 className="font-display font-bold text-xl lg:text-2xl text-ethio-ink" style={{ letterSpacing:'-0.02em' }}>
                <span className="text-ethio-primary">{results.count}</span> properties found
              </h3>
              <p className="text-sm text-ethio-muted mt-0.5">{results.summary}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleSave}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full transition-all"
                style={saved ? {
                  background:'#01579B', color:'#fff', border:'none',
                } : {
                  background:'#fff', color:'#01579B',
                  border:'1.5px solid rgba(1,87,155,0.2)',
                }}>
                {saved ? <Check size={13} /> : <Bookmark size={13} />}
                {saved ? 'Saved!' : 'Save search'}
              </button>
              <button onClick={onClose}
                className="flex items-center justify-center rounded-xl transition-all"
                style={{ width:34, height:34, background:'#F5FAFF', border:'1px solid #D6E8F7', color:'#546E7A', cursor:'pointer' }}
                onMouseEnter={e => { e.currentTarget.style.background='#E3F2FD'; e.currentTarget.style.color='#0D1B2A' }}
                onMouseLeave={e => { e.currentTarget.style.background='#F5FAFF'; e.currentTarget.style.color='#546E7A' }}>
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Active filters */}
          <div className="px-6 py-3 border-b border-ethio-border flex flex-wrap items-center gap-2"
            style={{ background:'#F8FCFF' }}>
            {results.activeFilters.length === 0
              ? <span className="text-xs text-ethio-muted">No filters applied — showing all listings</span>
              : <>
                  <span className="text-xs text-ethio-muted font-medium mr-1">Active:</span>
                  {results.activeFilters.map(f => (
                    <span key={f} className="badge badge-primary">
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </span>
                  ))}
                </>
            }
          </div>

          {/* Results grid */}
          <div className="p-5 lg:p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.items.length === 0 ? (
              <div className="col-span-full text-center py-14">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-ethio-tint flex items-center justify-center mb-4">
                  <SearchX size={28} style={{ color:'#01579B' }} />
                </div>
                <h4 className="font-display font-bold text-ethio-ink text-lg mb-2">No matches found</h4>
                <p className="text-sm text-ethio-muted mb-5 max-w-xs mx-auto">Try widening your price range, removing a filter, or selecting a different city.</p>
                <button type="button" onClick={onClose}
                  className="px-5 py-2.5 text-sm font-semibold text-white rounded-full transition-all hover:-translate-y-px"
                  style={{ background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 4px 12px -4px rgba(1,87,155,0.4)' }}>
                  Clear all filters
                </button>
              </div>
            ) : (
              results.items.map(p => (
                <article key={p.id} className="property-card group">
                  <a href={`/property/${p.id}`} className="block">
                    <div className="relative overflow-hidden" style={{ height:172, background:'#E3F2FD' }}>
                      {p.img
                        ? <img src={p.img} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt={propertyLabel(p)} loading="lazy" />
                        : <div className="w-full h-full flex items-center justify-center text-ethio-muted text-xs">No photo</div>}
                      {/* Badge */}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10 flex-wrap">
                        <span className="badge"
                          style={{ background: p.listing === 'rent' ? '#01579B' : '#E07A3E', color:'#fff', fontSize:10 }}>
                          {p.listing === 'rent' ? 'For Rent' : 'For Sale'}
                        </span>
                        <PremiumBadge property={p} plan={p.plan} />
                      </div>
                    </div>
                    <div className="property-card-body" style={{ padding:'14px 16px' }}>
                      <h4 className="font-bold text-ethio-ink text-sm leading-snug line-clamp-2 mb-1.5">{propertyLabel(p)}</h4>
                      <div className="flex items-center gap-2 text-xs text-ethio-muted mb-2">
                        {p.beds > 0 && <span className="flex items-center gap-1"><Bed size={11} style={{ color:'#01579B' }} />{p.beds}BR</span>}
                        {p.agent && <span className="flex items-center gap-1"><User size={11} style={{ color:'#01579B' }} />{p.agent}</span>}
                      </div>
                      <div className="flex items-center justify-between pt-2.5" style={{ borderTop:'1px solid #E3F2FD' }}>
                        <span className="font-display font-bold text-ethio-primary text-sm">{formatPrice(p.price, p.listing)}</span>
                        <span className="text-[11px] font-semibold text-ethio-primary flex items-center gap-1">
                          View <ArrowRight size={11} />
                        </span>
                      </div>
                    </div>
                  </a>
                </article>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-ethio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ background:'#F8FCFF' }}>
            <p className="text-xs text-ethio-muted">
              Showing top {results.items.length} matches ·{' '}
              <button onClick={handleSave} className="text-ethio-primary font-semibold">Save this search</button>
              {' '}for email alerts.
            </p>
            <button
              onClick={() => { onClose?.(); navigate('/properties') }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ethio-primary hover:gap-2.5 transition-all duration-200">
              See all {results.count} results <ArrowRight size={15} />
            </button>
          </div>

        </div>
      </div>
    </section>
  )
}
