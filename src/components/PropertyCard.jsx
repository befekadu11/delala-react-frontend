import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { formatPrice } from '../data/properties.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { addFavorite, removeFavorite } from '../services/propertyService.js'
import { useAuth } from '../context/AuthContext.jsx'

/**
 * Reusable property card.
 *
 * Every card shows a heart button — no need to pass showHeart/showSave.
 * Pass isSaved + favId when the parent already knows the favorites state
 * (e.g. Properties page, UserProfile favorites tab) so the heart renders
 * correctly on first paint without an extra round-trip.
 *
 * Props:
 *   property       — normalised listing object
 *   isSaved        — initial saved state (optional, default false)
 *   favId          — favorite record id needed to DELETE (optional)
 *   onSaveToggle   — callback(listingId, nowSaved) called after toggling
 *   className      — extra CSS classes on the root <Link>
 *
 * Deprecated (ignored, kept for call-site compatibility):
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
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [saved,      setSaved]      = useState(isSaved)
  const [localFavId, setLocalFavId] = useState(favId)
  const [loading,    setLoading]    = useState(false)

  const handleFavorite = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isAuthenticated) { navigate('/login'); return }
    if (loading) return
    setLoading(true)
    try {
      if (saved && localFavId) {
        await removeFavorite(localFavId)
        setSaved(false)
        setLocalFavId(null)
        onSaveToggle?.(property.id, false)
      } else {
        const fav = await addFavorite({ property_listing: property.id })
        setSaved(true)
        setLocalFavId(fav.id)
        onSaveToggle?.(property.id, true)
      }
    } catch (err) {
      // Surface the error so it's visible during debugging
      console.error('[PropertyCard] favorite toggle failed:', err?.response?.data ?? err?.message ?? err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Link
      to={`/property/${property.id}`}
      className={`property-card block rounded-2xl overflow-hidden group ${className}`}
      aria-label={propertyLabel(property)}
    >
      {/* Image */}
      <div className="property-card-image relative aspect-[4/3] bg-ethio-tint overflow-hidden">
        {property.img ? (
          <img
            src={property.img}
            alt={propertyLabel(property)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-ethio-tint flex items-center justify-center text-ethio-muted text-xs">
            No photo
          </div>
        )}

        {/* Favorite / heart button — always visible */}
        <button
          onClick={handleFavorite}
          disabled={loading}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center transition shadow-sm
            ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-110'}
            ${saved ? 'text-red-500' : 'text-slate-400 hover:text-red-400'}`}
          aria-label={saved ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart size={15} fill={saved ? 'currentColor' : 'none'} strokeWidth={2} />
        </button>
      </div>

      {/* Info */}
      <div className="property-card-body p-4">
        <p className={`text-xs font-semibold mb-1 ${
          property.listing === 'sale' ? 'text-ethio-for-sale' : 'text-ethio-primary'
        }`}>
          {property.listing === 'sale' ? 'For sale' : 'For rent'}
        </p>
        <p className="text-sm font-semibold text-ethio-ink leading-snug line-clamp-1">
          {propertyLabel(property)}
        </p>
        <p className="text-xs text-ethio-muted mt-0.5">
          {formatPrice(property.price, property.listing)}
        </p>
      </div>
    </Link>
  )
}
