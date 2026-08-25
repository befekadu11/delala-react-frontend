import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, MapPin, Bed, Bath, Ruler } from 'lucide-react'
import { formatPrice } from '../data/properties.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { addFavorite, removeFavorite } from '../services/propertyService.js'
import { useAuth } from '../context/AuthContext.jsx'
import PremiumBadge from './PremiumBadge.jsx'

/**
 * Reusable property card.
 *
 * Props:
 *   property       — normalised listing object
 *   isSaved        — initial saved state (optional, default false)
 *   favId          — favorite record id needed to DELETE (optional)
 *   onSaveToggle   — callback(listingId, nowSaved, newFavId?) called after toggling
 *   className      — extra CSS classes on the root <Link>
 *
 * Deprecated (ignored, kept for call-site compat):
 *   showHeart, showSave
 */
export default function PropertyCard({
  property,
  isSaved      = false,
  favId        = null,
  onSaveToggle = null,
  className    = '',
  // eslint-disable-next-line no-unused-vars
  showHeart,
  // eslint-disable-next-line no-unused-vars
  showSave,
}) {
  const { isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [saved,      setSaved]      = useState(isSaved)
  const [localFavId, setLocalFavId] = useState(favId)
  const [loading,    setLoading]    = useState(false)
  const [errFlash,   setErrFlash]   = useState(false)

  const handleFavorite = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isAuthenticated) { navigate('/login'); return }
    if (loading) return
    setLoading(true)

    // Optimistic update
    const wasSaved  = saved
    const prevFavId = localFavId
    setSaved(!wasSaved)
    if (wasSaved) setLocalFavId(null)

    try {
      if (wasSaved && prevFavId) {
        await removeFavorite(prevFavId)
        onSaveToggle?.(property.id, false)
      } else {
        const fav = await addFavorite({ property_listing: property.id, user: user?.id })
        setLocalFavId(fav.id)
        onSaveToggle?.(property.id, true, fav.id)
      }
    } catch (err) {
      // Roll back
      setSaved(wasSaved)
      setLocalFavId(prevFavId)
      setErrFlash(true)
      setTimeout(() => setErrFlash(false), 2000)
      console.error('[PropertyCard] favorite toggle failed:', err?.response?.data ?? err?.message ?? err)
    } finally {
      setLoading(false)
    }
  }

  const heartColor = errFlash ? '#F59E0B' : saved ? '#EF4444' : '#94A3B8'
  const heartFill  = saved && !errFlash ? heartColor : 'none'

  const isRent = property.listing === 'rent'

  return (
    <Link
      to={`/property/${property.id}`}
      className={`property-card block group ${className}`}
      style={{ position:'relative' }}
      aria-label={propertyLabel(property)}>

      {/* Image */}
      <div className="property-card-image" style={{ height:216 }}>
        {property.img ? (
          <img
            src={property.img}
            alt={propertyLabel(property)}
            className="w-full h-full object-cover"
            loading="lazy"
            style={{ pointerEvents:'none' }}
          />
        ) : (
          <div className="w-full h-full bg-ethio-tint flex items-center justify-center text-ethio-muted text-sm"
            style={{ pointerEvents:'none' }}>
            No photo
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background:'linear-gradient(to top, rgba(13,27,42,0.2) 0%, transparent 60%)' }} />

        {/* Badges container */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10 flex-wrap">
          <span className="badge"
            style={{
              background: isRent ? '#01579B' : '#E07A3E',
              color:'#fff',
              boxShadow: isRent
                ? '0 2px 8px -2px rgba(1,87,155,0.5)'
                : '0 2px 8px -2px rgba(224,122,62,0.5)',
            }}>
            {isRent ? 'For Rent' : 'For Sale'}
          </span>
          <PremiumBadge property={property} />
        </div>

        {/* Heart button */}
        <button
          type="button"
          onClick={handleFavorite}
          disabled={loading}
          aria-label={saved ? 'Remove from favorites' : 'Add to favorites'}
          style={{
            position:'absolute', top:12, right:12, zIndex:10,
            width:34, height:34, borderRadius:'50%',
            backgroundColor:'rgba(255,255,255,0.92)',
            border:'none', cursor: loading ? 'not-allowed' : 'pointer',
            display:'flex', alignItems:'center', justifyContent:'center',
            boxShadow:'0 2px 8px rgba(0,0,0,0.14)',
            opacity: loading ? 0.5 : 1,
            transform: errFlash ? 'scale(1.15)' : 'scale(1)',
            transition:'transform 0.15s, opacity 0.15s',
            backdropFilter:'none', WebkitBackdropFilter:'none',
          }}
          onMouseEnter={e => { if (!loading) e.currentTarget.style.transform='scale(1.1)' }}
          onMouseLeave={e => { if (!errFlash) e.currentTarget.style.transform='scale(1)' }}>
          <Heart size={15} fill={heartFill} stroke={heartColor} strokeWidth={2.5} />
        </button>
      </div>

      {/* Info */}
      <div className="property-card-body">
        <p className="text-sm font-bold text-ethio-ink leading-snug line-clamp-2 mb-2"
          style={{ letterSpacing:'-0.01em' }}>
          {propertyLabel(property)}
        </p>

        {/* Location if available */}
        {property.loc && (
          <div className="flex items-center gap-1 text-xs text-ethio-muted mb-2">
            <MapPin size={11} style={{ color:'#01579B', flexShrink:0 }} />
            <span className="truncate capitalize">{property.loc}</span>
          </div>
        )}

        {/* Metadata pills */}
        {(property.beds > 0 || property.baths > 0 || property.area > 0) && (
          <div className="flex items-center gap-2.5 text-xs text-ethio-muted mb-3 flex-wrap">
            {property.beds  > 0 && <span className="flex items-center gap-1"><Bed  size={11} style={{ color:'#01579B' }} />{property.beds} Beds</span>}
            {property.baths > 0 && <span className="flex items-center gap-1"><Bath size={11} style={{ color:'#01579B' }} />{property.baths} Baths</span>}
            {property.area  > 0 && <span className="flex items-center gap-1"><Ruler size={11} style={{ color:'#01579B' }} />{property.area} m²</span>}
          </div>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-1.5">
          <span className="font-display font-bold text-ethio-primary text-lg leading-none">
            {formatPrice(property.price, property.listing)}
          </span>
          {isRent && (
            <span className="text-[10px] text-ethio-muted font-medium">/month</span>
          )}
        </div>
      </div>
    </Link>
  )
}