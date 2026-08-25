import { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  UserCog, LogOut, Plus, Heart, ShieldCheck,
  Upload, X, CheckCircle, AlertCircle, Pencil, Eye,
  Clock, XCircle, MessageSquare, Bed, Bath, Ruler,
  Home, BadgeCheck, ArrowRight, Building2, Star,
  MapPin, BarChart3, CheckCircle2, Mail, Phone, FileText, Send,
  Zap, Sparkles,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import PropertyCard from '../components/PropertyCard.jsx'
import PremiumBadge from '../components/PremiumBadge.jsx'
import { useAuth, resolveAvatarUrl } from '../context/AuthContext.jsx'
import {
  getMyProperties, getListings, getFavorites, filterOwnFavorites, getVerifications, getPropertyImages,
  getPropertyTypes, getLocations, updateProperty, getDocumentTypes, updateListing,
} from '../services/propertyService.js'
import { getListingPlan, isBoosted, isPremiumBoosted } from '../utils/planHelper.js'
import { parseDRFError } from '../services/api.js'
import { formatPrice } from '../data/properties.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus.js'

const VSTATUS = {
  pending:  { label: 'Pending verification', bg:'#FEF9C3', color:'#854D0E', icon: Clock,        desc:'Your verification documents have been submitted and are under review by our team. This usually takes 1–2 business days.' },
  verified: { label: 'Verified',             bg:'#DCFCE7', color:'#166534', icon: CheckCircle2, desc:'Ownership verified! You can now create public listings and receive inquiries.' },
  rejected: { label: 'Verification Rejected', bg:'#FEE2E2', color:'#991B1B', icon: XCircle,      desc:'Verification was rejected by our team. Please review and update your ownership documents, and re-submit.' },
}

const LISTING_STATUS = {
  published:   { label:'Live',                 bg:'#DCFCE7', color:'#166534', desc:'Listing is published and live on the marketplace. Buyers can contact you directly.' },
  draft:       { label:'Pending Verification', bg:'#FEF9C3', color:'#854D0E', desc:'Listing details and payment proof have been submitted and are under review by our admin team.' },
  unpublished: { label:'Unpublished / Paused', bg:'#F3F4F6', color:'#4B5563', desc:'Listing is hidden from public searches (e.g. paused or temporarily unavailable).' },
  // Compatibility fallbacks:
  approved:    { label:'Live',                 bg:'#DCFCE7', color:'#166534', desc:'Listing is published and live on the marketplace.' },
  active:      { label:'Live',                 bg:'#DCFCE7', color:'#166534', desc:'Listing is published and live on the marketplace.' },
  pending:     { label:'Pending Verification', bg:'#FEF9C3', color:'#854D0E', desc:'Listing is under review by our admin team.' },
  rejected:    { label:'Rejected',             bg:'#FEE2E2', color:'#991B1B', desc:'Listing was rejected. Please review feedback or re-submit payment proof.' },
}

const ALLOWED_ID_TYPES   = ['image/jpeg','image/png','application/pdf']
const ALLOWED_FACE_TYPES = ['image/jpeg','image/png']
const MIME_LABEL = { 'image/jpeg':'JPG','image/png':'PNG','application/pdf':'PDF' }
function formatAllowed(types) { return types.map(t=>MIME_LABEL[t]||t).join(', ') }

function DocUpload({ label, hint, value, onChange, allowedTypes }) {
  const ref = useRef(null)
  const [typeError, setTypeError] = useState('')
  const validate = (file) => {
    if (!file) { onChange(null); setTypeError(''); return }
    if (!allowedTypes.includes(file.type)) {
      setTypeError(`Invalid type. Accepted: ${formatAllowed(allowedTypes)}`); onChange(null); return
    }
    setTypeError(''); onChange(file)
  }
  return (
    <div className="mb-5">
      <p className="text-sm font-semibold text-ethio-ink mb-2">{label}</p>
      <div
        onClick={() => ref.current?.click()}
        onDrop={e => { e.preventDefault(); validate(e.dataTransfer.files[0]) }}
        onDragOver={e => e.preventDefault()}
        className="rounded-card-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all"
        style={{
          borderColor: typeError ? '#FCA5A5' : value ? '#22C55E' : '#B3D9F5',
          background:  typeError ? '#FFF5F5' : value ? '#F0FDF4' : '#F5FAFF',
        }}>
        {value ? (
          <div className="flex flex-col items-center gap-2">
            {(value.type.startsWith('image/')) && (
              <img src={URL.createObjectURL(value)} alt="Preview"
                className="w-20 h-20 object-cover rounded-xl border-2 border-green-200" />
            )}
            {value.type === 'application/pdf' && (
              <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center text-2xl">📄</div>
            )}
            <span className="text-xs font-semibold text-green-700">✓ {value.name}</span>
            <button type="button" onClick={ev => { ev.stopPropagation(); onChange(null); setTypeError('') }}
              className="text-xs text-ethio-muted flex items-center gap-1 hover:text-red-500 transition">
              <X size={12} /> Remove
            </button>
          </div>
        ) : (
          <>
            <Upload size={24} className="mx-auto mb-2 text-ethio-accent-pale" />
            <p className="text-sm text-ethio-muted">{hint || 'Click or drag to upload'}</p>
            <p className="text-xs text-ethio-muted/60 mt-1">Accepted: {formatAllowed(allowedTypes)}</p>
          </>
        )}
        <input ref={ref} type="file" accept={allowedTypes.join(',')} className="hidden"
          onChange={e => validate(e.target.files[0])} />
      </div>
      {typeError && <p className="text-xs text-red-500 mt-1.5">⚠ {typeError}</p>}
    </div>
  )
}

function resolveImg(obj) {
  if (!obj) return ''
  if (obj.primary_image?.image_url) return obj.primary_image.image_url
  if (Array.isArray(obj.images) && obj.images.length > 0) {
    const primary = obj.images.find(i=>i.is_primary)||obj.images[0]
    return primary?.image_url || ''
  }
  return obj.image_url || obj.img || ''
}

function normaliseProperty(p, listings, verifications, images, typeMap={}, locMap={}) {
  const loc    = p.location || {}
  const linked = listings.find(l => String(l.property?.id ?? l.property) === String(p.id))
  const verif  = verifications.find(v => String(v.property) === String(p.id) || String(v.property?.id) === String(p.id))
  const myImages = (images||[]).filter(img => String(img.property)===String(p.id)||String(img.property?.id)===String(p.id))
  const primaryImg = myImages.find(img=>img.is_primary)||myImages[0]

  let resubmittedMap = {}
  try {
    resubmittedMap = JSON.parse(localStorage.getItem('ethiodelala_resubmitted_props') || '{}')
  } catch {}

  const resubEntry = resubmittedMap[String(p.id)]

  let finalVerifStatus = verif?.status || 'pending'
  let finalRemarks = verif?.remarks || ''

  if (verif?.status === 'verified') {
    // If backend DB says verified, remove from resubmission map
    finalVerifStatus = 'verified'
    if (resubEntry) {
      delete resubmittedMap[String(p.id)]
      try { localStorage.setItem('ethiodelala_resubmitted_props', JSON.stringify(resubmittedMap)) } catch {}
    }
  } else if (resubEntry && resubEntry.status === 'pending') {
    // Property was recently resubmitted by user — keep as pending verification
    finalVerifStatus = 'pending'
    finalRemarks = ''
  }

  return {
    ...p,
    img:            primaryImg?.image_url || resolveImg(p),
    loc:            loc.sub_city || loc.neighborhood || locMap[p.location] || '',
    type:           p.property_type?.name || typeMap[p.property_type] || p.property_type || '',
    beds:           p.bedrooms ?? 0, baths: p.bathrooms ?? 0, area: p.area_sqm ?? 0,
    price:          linked?.price        || 0,
    listing_type:   linked?.listing_type || 'sale',
    listing_id:     linked?.id           || null,
    listing_status: linked?.status       || null,
    verif_status:   finalVerifStatus,
    verif_remarks:  finalRemarks,
    verif_id:       verif?.id       || null,
  }
}

function normaliseListing(l, typeMap={}, locMap={}, images=[]) {
  const prop   = (typeof l.property==='object'&&l.property) ? l.property : {}
  const loc    = (typeof prop.location==='object'&&prop.location) ? prop.location : {}
  const propId = prop.id ?? l.property
  const myImages = (images||[]).filter(img => String(img.property)===String(propId)||String(img.property?.id)===String(propId))
  const primaryImg = myImages.find(img=>img.is_primary)||myImages[0]
  return {
    ...l,
    img:     primaryImg?.image_url || resolveImg(l) || resolveImg(prop),
    listing: l.listing_type || '',
    type:    prop.property_type?.name || typeMap[prop.property_type?.id??prop.property_type] || prop.property_type || '',
    loc:     loc.sub_city || loc.neighborhood || locMap[prop.location?.id??prop.location] || '',
    beds:    prop.bedrooms??0, baths: prop.bathrooms??0, area: prop.area_sqm??0,
    status:  l.status || 'draft', price: l.price || 0,
  }
}

const TABS = [
  { id:'properties', label:'My Properties', icon: Building2 },
  { id:'favorites',  label:'Favorites',     icon: Heart     },
  { id:'verify',     label:'Verification',  icon: ShieldCheck },
]

const DEFAULT_DOC_TYPES = [
  { id: 'title_deed',        name: 'Title Deed' },
  { id: 'ownership',         name: 'Ownership Certificate' },
  { id: 'sale_agreement',    name: 'Sales Agreement' },
  { id: 'power_of_attorney', name: 'Power of Attorney' },
  { id: 'id_card',           name: 'National / Kebele ID' },
  { id: 'other',             name: 'Other Official Document' },
]

export default function UserProfile() {
  const { user, logout, submitVerification } = useAuth()
  const navigate  = useNavigate()
  const routeLoc  = useLocation()

  const [showSubmitBanner, setShowSubmitBanner] = useState(false)
  const [showEditBanner,   setShowEditBanner]   = useState(false)
  const [showDeleteBanner, setShowDeleteBanner] = useState(false)
  const [deletedReason,    setDeletedReason]    = useState('')

  useEffect(() => {
    if (routeLoc.state?.submittedListing) {
      setShowSubmitBanner(true)
      const t = setTimeout(() => setShowSubmitBanner(false), 8000)
      return () => clearTimeout(t)
    }
    if (routeLoc.state?.editedProperty) {
      setShowEditBanner(true)
      const t = setTimeout(() => setShowEditBanner(false), 5000)
      return () => clearTimeout(t)
    }
    if (routeLoc.state?.deletedProperty) {
      setShowDeleteBanner(true)
      setDeletedReason(routeLoc.state?.deletedReason || '')
      const t = setTimeout(() => setShowDeleteBanner(false), 6000)
      return () => clearTimeout(t)
    }
  }, [routeLoc.state])

  const [tab,           setTab]           = useState('properties')
  const [myProps,       setMyProps]       = useState([])
  const [favorites,     setFavorites]     = useState([])
  const [allListings,   setAllListings]   = useState([])
  const [images,        setImages]        = useState([])
  const [propsLoading,  setPropsLoading]  = useState(true)
  const [favsLoading,   setFavsLoading]   = useState(true)
  const [propsError,    setPropsError]    = useState('')
  const [favsError,     setFavsError]     = useState('')
  const [typeMap,       setTypeMap]       = useState({})
  const [locMap,        setLocMap]        = useState({})
  const [docTypes,      setDocTypes]      = useState(DEFAULT_DOC_TYPES)

  const [idFile,        setIdFile]        = useState(null)
  const [faceFile,      setFaceFile]      = useState(null)
  const [verifyLoading, setVerifyLoading] = useState(false)
  const [verifyDone,    setVerifyDone]    = useState(!!user?.idVerified)
  const [verifyError,   setVerifyError]   = useState('')

  // ── Real Resubmission Modal State ──────────────────────────────────────────
  const [resubmitProp,     setResubmitProp]     = useState(null)
  const [resubmitDocType,  setResubmitDocType]  = useState('title_deed')
  const [resubmitDocFile,  setResubmitDocFile]  = useState(null)
  const [resubmitNotes,    setResubmitNotes]    = useState('')
  const [resubmitLoading,  setResubmitLoading]  = useState(false)
  const [resubmitError,    setResubmitError]    = useState('')
  const [resubmitSuccess,  setResubmitSuccess]  = useState('')

  const handleOpenResubmit = (property) => {
    setResubmitProp(property)
    setResubmitDocType('title_deed')
    setResubmitDocFile(null)
    setResubmitNotes('')
    setResubmitError('')
    setResubmitSuccess('')
  }

  const handleCloseResubmit = () => {
    setResubmitProp(null)
    setResubmitDocFile(null)
    setResubmitNotes('')
    setResubmitError('')
    setResubmitSuccess('')
  }

  const handleSubmitResubmission = async (e) => {
    e.preventDefault()
    if (!resubmitDocFile) {
      setResubmitError('Please select and upload your ownership document file.')
      return
    }
    setResubmitLoading(true)
    setResubmitError('')
    try {
      const fd = new FormData()
      fd.append('document_type', resubmitDocType)
      fd.append('document', resubmitDocFile)
      if (resubmitNotes.trim()) {
        const currentDesc = resubmitProp.description || ''
        const updatedDesc = currentDesc ? `${currentDesc}\n\n[Resubmission Note]: ${resubmitNotes.trim()}` : resubmitNotes.trim()
        fd.append('description', updatedDesc)
      }

      await updateProperty(resubmitProp.id, fd)

      // Persist resubmission state in localStorage so status stays 'pending' (Pending verification)
      try {
        const resubMap = JSON.parse(localStorage.getItem('ethiodelala_resubmitted_props') || '{}')
        resubMap[String(resubmitProp.id)] = {
          status: 'pending',
          resubmittedAt: new Date().toISOString(),
        }
        localStorage.setItem('ethiodelala_resubmitted_props', JSON.stringify(resubMap))
      } catch {}

      // Instantly reflect in UI
      setMyProps(prev => prev.map(item => {
        if (String(item.id) === String(resubmitProp.id)) {
          return {
            ...item,
            verif_status: 'pending',
            verif_remarks: '',
          }
        }
        return item
      }))

      setResubmitSuccess('Verification documents re-submitted! Status changed to Pending Verification.')
      setTimeout(() => {
        handleCloseResubmit()
        fetchProps()
      }, 1500)
    } catch (err) {
      setResubmitError(parseDRFError(err) || err.message || 'Failed to re-submit verification documents.')
    } finally {
      setResubmitLoading(false)
    }
  }

  // ── Edit Listing Modal State & Methods ─────────────────────────────────────
  const [editListingProp,     setEditListingProp]     = useState(null)
  const [editListingPrice,    setEditListingPrice]    = useState('')
  const [editListingType,     setEditListingType]     = useState('sale')
  const [editListingStatus,   setEditListingStatus]   = useState('published')
  const [editListingLoading,  setEditListingLoading]  = useState(false)
  const [editListingError,    setEditListingError]    = useState('')
  const [editListingSuccess,  setEditListingSuccess]  = useState('')

  const handleOpenEditListing = (property) => {
    setEditListingProp(property)
    setEditListingPrice(property.price ? String(property.price) : '')
    setEditListingType(property.listing_type || 'sale')
    setEditListingStatus(property.listing_status || 'published')
    setEditListingError('')
    setEditListingSuccess('')
  }

  const handleCloseEditListing = () => {
    setEditListingProp(null)
    setEditListingError('')
    setEditListingSuccess('')
  }

  const handleSaveEditListing = async (e) => {
    e.preventDefault()
    if (!editListingPrice || !String(editListingPrice).replace(/\D/g, '')) {
      setEditListingError('Please enter a valid listing price.')
      return
    }
    setEditListingLoading(true)
    setEditListingError('')
    try {
      const cleanPrice = String(Number(String(editListingPrice).replace(/\D/g, '')) || 0)
      await updateListing(editListingProp.listing_id, {
        price:        cleanPrice,
        listing_type: editListingType,
        price_period: editListingType === 'rent' ? 'monthly' : 'total',
      })

      // Update state immediately in UI
      setMyProps(prev => prev.map(item => {
        if (String(item.id) === String(editListingProp.id)) {
          return {
            ...item,
            price:        Number(cleanPrice),
            listing_type: editListingType,
          }
        }
        return item
      }))

      setEditListingSuccess('Listing details updated successfully!')
      setTimeout(() => {
        handleCloseEditListing()
        fetchProps()
      }, 1200)
    } catch (err) {
      setEditListingError(parseDRFError(err) || err.message || 'Failed to update listing.')
    } finally {
      setEditListingLoading(false)
    }
  }

  const handleUpgradeListing = (property, targetPlan = 'boost') => {
    handleCloseEditListing()
    navigate('/payment', {
      state: {
        selectedProps: [property],
        isUpgrade: true,
        existingListingId: property.listing_id,
        defaultPlan: targetPlan,
      }
    })
  }

  const fetchProps = useCallback(() => {
    if (!user) return
    setPropsLoading(true); setPropsError('')
    Promise.all([
      getMyProperties(),
      getListings(),
      getVerifications(),
      getPropertyImages(),
      getPropertyTypes(),
      getLocations(),
      getDocumentTypes(),
    ])
      .then(([props, listings, verifs, imgs, types, locs, dTypes]) => {
        const mine = (Array.isArray(props)?props:[]).filter(p=>String(p.owner)===String(user.id))
        const lArr = Array.isArray(listings)?listings:[]
        const vArr = Array.isArray(verifs)?verifs:[]
        const iArr = Array.isArray(imgs)?imgs:[]
        const tMap = Object.fromEntries((Array.isArray(types)?types:[]).map(t=>[t.id,t.name]))
        const lMap = Object.fromEntries((Array.isArray(locs)?locs:[]).map(l=>[l.id,l.neighborhood||l.sub_city||'']))
        setTypeMap(tMap); setLocMap(lMap); setImages(iArr)
        if (Array.isArray(dTypes) && dTypes.length > 0) {
          setDocTypes(dTypes)
        }
        setMyProps(mine.map(p=>normaliseProperty(p,lArr,vArr,iArr,tMap,lMap)))
        setAllListings(lArr)
      })
      .catch(err=>setPropsError(parseDRFError(err)||'Failed to load properties.'))
      .finally(()=>setPropsLoading(false))
  }, [user])

  const fetchFavs = useCallback(() => {
    if (!user) return
    setFavsLoading(true); setFavsError('')
    getFavorites()
      .then(data=>setFavorites(filterOwnFavorites(data, user.id)))
      .catch(err=>setFavsError(parseDRFError(err)||'Failed to load saved properties.'))
      .finally(()=>setFavsLoading(false))
  }, [user])

  useEffect(() => { fetchProps() }, [fetchProps])
  useEffect(() => { fetchFavs()  }, [fetchFavs])
  useRefetchOnFocus(fetchProps)
  useRefetchOnFocus(fetchFavs)

  const handleLogout = () => { logout(); navigate('/') }

  const handleVerify = async () => {
    if (!idFile)   { setVerifyError('Please upload your ID document.'); return }
    if (!faceFile) { setVerifyError('Please upload a face photo.');     return }
    setVerifyError(''); setVerifyLoading(true)
    try {
      await submitVerification({ idFile, faceFile })
      setVerifyDone(true)
    } catch (err) {
      setVerifyError(err.message)
    } finally {
      setVerifyLoading(false)
    }
  }

  const isAccountVerified = verifyDone || user?.idVerified || user?.phone_verified
  const avatarSrc = resolveAvatarUrl(user?.profile_picture || user?.avatarUrl || user?.avatar_url) || null

  const favListings = favorites
    .map(fav => {
      const lid = String(fav.property_listing?.id ?? fav.property_listing)
      const l   = allListings.find(l => String(l.id) === lid)
      const tgt = l || (typeof fav.property_listing==='object' ? fav.property_listing : null)
      return tgt ? { ...normaliseListing(tgt, typeMap, locMap, images), _favId: fav.id } : null
    })
    .filter(Boolean)

  const statItems = [
    { label:'Properties', value: myProps.length,                                                                            icon: Building2,    color:'#01579B', bg:'#E3F2FD' },
    { label:'Verified',   value: myProps.filter(p=>p.verif_status==='verified').length,                                     icon: BadgeCheck,   color:'#166534', bg:'#DCFCE7' },
    { label:'Live',       value: myProps.filter(p=>p.listing_status==='published'||p.listing_status==='active').length,     icon: BarChart3,    color:'#1E40AF', bg:'#DBEAFE' },
    { label:'Favorites',  value: favorites.length,                                                                          icon: Heart,        color:'#DC2626', bg:'#FEE2E2' },
  ]

  return (
    <div className="min-h-screen" style={{ background:'linear-gradient(180deg, #F0F8FF 0%, #ffffff 240px)' }}>
      <Navbar />

      {/* Banners */}
      {showSubmitBanner && (
        <div style={{ background:'#DCFCE7', borderBottom:'1px solid #BBF7D0' }}>
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={18} style={{ color:'#166534', flexShrink:0 }} />
              <div>
                <p className="text-sm font-bold text-green-800">
                  {routeLoc.state?.plan === 'free'
                    ? 'Free listing published live!'
                    : 'Listing submitted for payment review'}
                </p>
                <p className="text-xs text-green-700/80 mt-0.5">
                  {routeLoc.state?.plan === 'free'
                    ? 'Your property is now live on the marketplace directory and search results.'
                    : 'Your payment screenshot is under review by staff and will be boosted once verified.'}
                </p>
              </div>
            </div>
            <button onClick={()=>setShowSubmitBanner(false)} style={{ color:'#166534', background:'none', border:'none', cursor:'pointer' }}>
              <X size={16} />
            </button>
          </div>
        </div>
      )}
      {showEditBanner && (
        <div style={{ background:'#DCFCE7', borderBottom:'1px solid #BBF7D0' }}>
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} style={{ color:'#166534', flexShrink:0 }} />
              <p className="text-sm font-bold text-green-800">Property updated successfully</p>
            </div>
            <button onClick={()=>setShowEditBanner(false)} style={{ color:'#166534', background:'none', border:'none', cursor:'pointer' }}>
              <X size={16} />
            </button>
          </div>
        </div>
      )}
      {showDeleteBanner && (
        <div style={{ background:'#FEF2F2', borderBottom:'1px solid #FECACA' }}>
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} style={{ color:'#DC2626', flexShrink:0 }} />
              <p className="text-sm font-bold text-red-800">
                Property removed successfully {deletedReason ? `(${deletedReason === 'sold' ? 'Marked as Sold' : deletedReason === 'rented' ? 'Marked as Rented' : 'Closed'})` : ''}.
              </p>
            </div>
            <button onClick={()=>setShowDeleteBanner(false)} style={{ color:'#DC2626', background:'none', border:'none', cursor:'pointer' }}>
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* ── Profile card ── */}
        <div className="rounded-card-2xl border border-ethio-border mb-8 overflow-hidden"
          style={{ background:'#ffffff', boxShadow:'0 4px 24px rgba(1,87,155,0.08), 0 1px 4px rgba(1,87,155,0.05)' }}>

          {/* Cover strip */}
          <div className="h-28 relative"
            style={{ background:'linear-gradient(135deg, #0a1628 0%, #01579B 60%, #0d6da5 100%)' }}>
            <div className="absolute inset-0 opacity-20"
              style={{ backgroundImage:'radial-gradient(circle at 30% 50%, rgba(41,182,246,0.5) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.15) 0%, transparent 40%)' }} />
          </div>

          <div className="px-6 pb-6">
            {/* Avatar row */}
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-12 mb-4">
              <div className="relative self-start">
                <div className="w-24 h-24 rounded-full border-4 border-white overflow-hidden flex items-center justify-center text-3xl font-black text-white"
                  style={{ background:'linear-gradient(135deg, #01579B 0%, #29B6F6 100%)', boxShadow:'0 8px 24px -6px rgba(1,87,155,0.45)' }}>
                  {avatarSrc
                    ? <img src={avatarSrc} alt="avatar" className="h-full w-full object-cover" />
                    : (user?.name||'U')[0]?.toUpperCase()}
                </div>
                {isAccountVerified && (
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full border-2 border-white flex items-center justify-center"
                    style={{ background:'#16A34A' }}>
                    <CheckCircle2 size={14} className="text-white" />
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <Link to="/edit-profile"
                  className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-white transition-all hover:-translate-y-px"
                  style={{ padding:'8px 16px', background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 4px 12px -4px rgba(1,87,155,0.4)' }}>
                  <UserCog size={14} /> Edit profile
                </Link>
                <Link to="/add-property"
                  className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold transition-all hover:-translate-y-px"
                  style={{ padding:'8px 16px', background:'#ffffff', border:'1.5px solid #D6E8F7', color:'#01579B', boxShadow:'0 2px 8px rgba(1,87,155,0.07)' }}>
                  <Plus size={14} /> Add property
                </Link>
                <button onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold transition-all hover:-translate-y-px"
                  style={{ padding:'8px 16px', background:'#FEF2F2', border:'1.5px solid #FCA5A5', color:'#DC2626', cursor:'pointer' }}>
                  <LogOut size={14} /> Log out
                </button>
              </div>
            </div>

            {/* Name / info */}
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-xl font-black text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
                {user?.name || user?.full_name || 'Your Name'}
              </h1>
              {isAccountVerified && (
                <span className="badge badge-verified flex items-center gap-1">
                  <ShieldCheck size={10} /> Verified
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 text-sm text-ethio-muted mt-2">
              {user?.email && (
                <span className="flex items-center gap-1.5">
                  <Mail size={14} className="text-ethio-primary shrink-0" />
                  {user.email}
                </span>
              )}
              {(user?.phone || user?.phone_number) && (
                <span className="flex items-center gap-1.5">
                  <Phone size={14} className="text-ethio-primary shrink-0" />
                  {user?.phone || user?.phone_number}
                </span>
              )}
              {(user?.address || user?.profile?.address) ? (
                <span className="flex items-center gap-1.5 text-slate-800 font-medium bg-sky-50/80 px-2.5 py-0.5 rounded-full border border-sky-100">
                  <MapPin size={14} className="text-ethio-primary shrink-0" />
                  <span>{user?.address || user?.profile?.address}</span>
                </span>
              ) : (
                <Link to="/edit-profile" className="flex items-center gap-1 text-xs font-semibold text-ethio-primary hover:underline bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200">
                  <MapPin size={12} className="text-slate-400 shrink-0" />
                  + Add location / city
                </Link>
              )}
            </div>

            {/* Stats row */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {statItems.map(s => {
                const Icon = s.icon
                return (
                  <div key={s.label} className="rounded-card p-3 text-center border"
                    style={{ background: s.bg, borderColor:'transparent' }}>
                    <Icon size={16} className="mx-auto mb-1.5" style={{ color: s.color }} />
                    <div className="text-2xl font-black" style={{ color: s.color }}>{s.value}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wide mt-0.5" style={{ color: s.color, opacity:0.7 }}>{s.label}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* ── Tab bar ── */}
        <div className="flex items-center gap-1 mb-6 overflow-x-auto no-scrollbar">
          {TABS.map(t => {
            const Icon = t.icon
            const isActive = tab === t.id
            return (
              <button key={t.id} onClick={()=>setTab(t.id)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200"
                style={isActive ? {
                  padding:'9px 20px',
                  background:'linear-gradient(145deg, #0d6da5, #01579B)',
                  color:'#ffffff',
                  boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)',
                  border:'none',
                } : {
                  padding:'9px 20px',
                  background:'#ffffff',
                  color:'#546E7A',
                  border:'1.5px solid #D6E8F7',
                }}>
                <Icon size={14} />
                {t.label}
                {t.id==='verify' && !isAccountVerified && (
                  <span className="inline-block w-2 h-2 rounded-full ml-0.5" style={{ background:'#29B6F6' }} />
                )}
              </button>
            )
          })}
        </div>

        {/* ── My Properties ── */}
        {tab === 'properties' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-ethio-ink">My properties ({myProps.length})</h2>
              <Link to="/add-property"
                className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold text-white transition-all hover:-translate-y-px"
                style={{ padding:'8px 14px', background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 4px 12px -4px rgba(1,87,155,0.4)' }}>
                <Plus size={13} /> Add new
              </Link>
            </div>

            {propsLoading ? (
              <div className="flex justify-center py-16">
                <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
              </div>
            ) : propsError ? (
              <div className="rounded-card-xl border border-red-100 text-center py-12 px-6" style={{ background:'#FEF2F2' }}>
                <p className="text-sm text-red-600 mb-3">{propsError}</p>
                <button onClick={fetchProps}
                  className="px-5 py-2 text-white text-xs font-semibold rounded-full"
                  style={{ background:'#01579B' }}>
                  Retry
                </button>
              </div>
            ) : myProps.length === 0 ? (
              <EmptyState icon={Building2} title="No properties yet" text="Add your first property to get started.">
                <Link to="/add-property"
                  className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-white mt-4"
                  style={{ padding:'10px 20px', background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 4px 12px -4px rgba(1,87,155,0.4)' }}>
                  <Plus size={14} /> Add your first property
                </Link>
              </EmptyState>
            ) : (
              <div className="space-y-3">
                {myProps.map(p => {
                  const vs   = VSTATUS[p.verif_status] || VSTATUS.pending
                  const VIcon = vs.icon
                  const ls   = p.listing_status ? (LISTING_STATUS[p.listing_status] || LISTING_STATUS.draft) : null
                  return (
                    <div key={p.id} className="rounded-card-xl border border-ethio-border overflow-hidden transition-all hover:border-ethio-primary/30"
                      style={{ background:'#ffffff', boxShadow:'0 2px 10px rgba(1,87,155,0.05)' }}>
                      <div className="flex items-start gap-4 p-4">
                        {/* Thumbnail */}
                        <div className="w-24 h-18 rounded-card overflow-hidden shrink-0"
                          style={{ height:72, background:'#E3F2FD' }}>
                          {p.img
                            ? <img src={p.img} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center">
                                <Building2 size={20} style={{ color:'#B3D9F5' }} />
                              </div>}
                        </div>

                        <div className="flex-1 min-w-0">
                          {/* Title + badges */}
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <p className="text-sm font-bold text-ethio-ink leading-snug">{propertyLabel(p)}</p>
                            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                              <span className="badge" style={{ background:vs.bg, color:vs.color, display:'inline-flex', alignItems:'center', gap:3 }}>
                                <VIcon size={10} /> {vs.label}
                              </span>
                              {ls && (
                                <span className="badge" style={{ background:ls.bg, color:ls.color }}>
                                  {ls.label}
                                </span>
                              )}
                              {p.listing_id && (
                                <PremiumBadge plan={getListingPlan({ id: p.listing_id, property: p.id })} size="sm" />
                              )}
                            </div>
                          </div>

                          {/* Metadata */}
                          <div className="flex items-center gap-3 text-xs text-ethio-muted mb-1.5">
                            {p.beds  > 0 && <span className="flex items-center gap-1"><Bed  size={11} style={{ color:'#01579B' }} />{p.beds}</span>}
                            {p.baths > 0 && <span className="flex items-center gap-1"><Bath size={11} style={{ color:'#01579B' }} />{p.baths}</span>}
                            {p.area  > 0 && <span className="flex items-center gap-1"><Ruler size={11} style={{ color:'#01579B' }} />{p.area} m²</span>}
                            {p.loc && <span className="flex items-center gap-1"><MapPin size={11} style={{ color:'#01579B' }} />{p.loc}</span>}
                          </div>

                          {p.price > 0 && (
                            <p className="text-sm font-bold text-ethio-primary">{formatPrice(Number(p.price), p.listing_type)}</p>
                          )}

                          {/* Verification Guidance text */}
                          {p.verif_status !== 'rejected' && (
                            <p className="text-xs text-ethio-muted mt-1.5 leading-relaxed">{vs.desc}</p>
                          )}

                          {/* Rejected Verification in Light Red Palette */}
                          {p.verif_status === 'rejected' && (
                            <div className="mt-3 p-3.5 rounded-xl border border-red-200/90 bg-red-50 text-red-950 shadow-sm">
                              <div className="flex items-start gap-2.5">
                                <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                                  <XCircle size={15} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-xs font-bold text-red-900 uppercase tracking-wide flex items-center gap-1.5">
                                    Verification Rejected
                                  </h4>
                                  <p className="text-xs text-red-700 mt-1 leading-relaxed">
                                    {p.verif_remarks
                                      ? p.verif_remarks
                                      : 'Your property ownership documents were rejected by our review team. Please check the requirements, upload a valid title deed or proof of ownership, and re-submit.'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Listing Status Guidance */}
                          {ls && ls.desc && (
                            <div className="mt-2 p-2.5 rounded-card text-xs leading-relaxed"
                              style={{ background: ls.bg, color: ls.color }}>
                              <strong>{ls.label} Status:</strong> {ls.desc}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action footer */}
                      <div className="flex items-center gap-2 px-4 py-3 border-t border-ethio-border flex-wrap"
                        style={{ background:'#F8FCFF' }}>
                        <Link to={`/add-property?edit=${p.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold transition-all"
                          style={{ padding:'6px 14px', background:'#fff', border:'1.5px solid #D6E8F7', color:'#546E7A' }}
                          onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(1,87,155,0.3)';e.currentTarget.style.color='#01579B'}}
                          onMouseLeave={e=>{e.currentTarget.style.borderColor='#D6E8F7';e.currentTarget.style.color='#546E7A'}}>
                          <Pencil size={12} /> Edit Property
                        </Link>

                        {p.verif_status==='verified' && !p.listing_id && (
                          <Link to="/list-property"
                            className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold text-white ml-auto transition-all hover:-translate-y-px"
                            style={{ padding:'6px 14px', background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 3px 10px -3px rgba(1,87,155,0.4)' }}>
                            Create listing <ArrowRight size={12} />
                          </Link>
                        )}

                        {p.verif_status==='verified' && p.listing_id && (
                          <div className="flex items-center gap-2 ml-auto flex-wrap">
                            <button
                              type="button"
                              onClick={() => handleOpenEditListing(p)}
                              className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer"
                              style={{ padding:'6px 13px', background:'#F0F9FF', border:'1.5px solid #BAE6FD', color:'#0369A1' }}
                            >
                              <Pencil size={12} /> Edit Listing
                            </button>

                            {/* Boost / Upgrade Button */}
                            {!isBoosted({ id: p.listing_id, property: p.id }) ? (
                              <button
                                type="button"
                                onClick={() => handleUpgradeListing(p, 'boost')}
                                className="inline-flex items-center gap-1.5 rounded-full text-xs font-bold text-white transition-all hover:-translate-y-px cursor-pointer"
                                style={{ padding:'6px 14px', background:'linear-gradient(145deg, #F59E0B, #D97706)', boxShadow:'0 3px 10px -3px rgba(245,158,11,0.4)' }}
                              >
                                <Zap size={12} /> Boost Listing <ArrowRight size={12} />
                              </button>
                            ) : !isPremiumBoosted({ id: p.listing_id, property: p.id }) ? (
                              <button
                                type="button"
                                onClick={() => handleUpgradeListing(p, 'premium')}
                                className="inline-flex items-center gap-1.5 rounded-full text-xs font-bold text-white transition-all hover:-translate-y-px cursor-pointer"
                                style={{ padding:'6px 14px', background:'linear-gradient(145deg, #8B5CF6, #6D28D9)', boxShadow:'0 3px 10px -3px rgba(139,92,246,0.4)' }}
                              >
                                <Sparkles size={12} /> Upgrade to Premium 💎
                              </button>
                            ) : null}

                            <Link to={`/property/${p.listing_id}`}
                              className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold transition-all"
                              style={{ padding:'6px 13px', background:'#E3F2FD', color:'#01579B', border:'1px solid rgba(1,87,155,0.15)' }}>
                              <Eye size={12} /> View
                            </Link>
                          </div>
                        )}

                        {p.verif_status==='rejected' && (
                          <button
                            type="button"
                            onClick={() => handleOpenResubmit(p)}
                            className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold text-white ml-auto transition-all hover:-translate-y-px cursor-pointer"
                            style={{ padding:'6px 14px', background:'linear-gradient(145deg, #DC2626, #991B1B)', boxShadow:'0 3px 10px -3px rgba(220,38,38,0.4)' }}>
                            <Upload size={12} /> Re-submit <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Favorites ── */}
        {tab === 'favorites' && (
          <div>
            <h2 className="text-base font-bold text-ethio-ink mb-5">Saved properties ({favListings.length})</h2>
            {favsLoading ? (
              <div className="flex justify-center py-16">
                <span className="inline-block w-8 h-8 border-4 border-ethio-primary/20 border-t-ethio-primary rounded-full animate-spin" />
              </div>
            ) : favsError ? (
              <div className="rounded-card-xl border border-red-100 text-center py-12" style={{ background:'#FEF2F2' }}>
                <p className="text-sm text-red-600 mb-3">{favsError}</p>
                <button onClick={fetchFavs} className="px-5 py-2 text-white text-xs font-semibold rounded-full" style={{ background:'#01579B' }}>Retry</button>
              </div>
            ) : favListings.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {favListings.map(p => (
                  <PropertyCard key={p.id} property={p} isSaved={true} favId={p._favId}
                    onSaveToggle={(listingId, nowSaved) => {
                      if (!nowSaved) {
                        setFavorites(prev => prev.filter(f =>
                          String(f.property_listing?.id ?? f.property_listing) !== String(listingId)
                        ))
                      }
                    }} />
                ))}
              </div>
            ) : (
              <EmptyState icon={Heart} title="No favorites yet" text="Tap the heart on any listing to save it here." />
            )}
          </div>
        )}

        {/* ── Verification ── */}
        {tab === 'verify' && (
          <div style={{ maxWidth:480 }}>
            <div className="section-chip mb-4">
              <ShieldCheck size={11} /> IDENTITY VERIFICATION
            </div>
            <h2 className="text-xl font-black text-ethio-ink mb-1" style={{ letterSpacing:'-0.02em' }}>Verify your identity</h2>
            <p className="text-sm text-ethio-muted mb-6">Required to list properties and contact sellers.</p>

            {isAccountVerified ? (
              <div className="rounded-card-2xl border border-green-200 p-10 text-center"
                style={{ background:'linear-gradient(135deg, #F0FDF4 0%, #ffffff 100%)' }}>
                <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ background:'#DCFCE7' }}>
                  <CheckCircle2 size={32} style={{ color:'#16A34A' }} />
                </div>
                <p className="text-lg font-black text-ethio-ink mb-1">Identity verified!</p>
                <p className="text-sm text-ethio-muted">You can list properties and contact sellers without restrictions.</p>
              </div>
            ) : (
              <div className="rounded-card-2xl border border-ethio-border p-6"
                style={{ background:'#ffffff', boxShadow:'0 2px 12px rgba(1,87,155,0.06)' }}>
                {verifyError && (
                  <div className="mb-4 p-3 rounded-card text-sm flex items-center gap-2"
                    style={{ background:'#FEF2F2', border:'1px solid #FCA5A5', color:'#DC2626' }}>
                    <AlertCircle size={14} style={{ flexShrink:0 }} /> {verifyError}
                  </div>
                )}
                <DocUpload label="ID document (Kebele ID or National ID)"
                  hint="Click or drag to upload" allowedTypes={ALLOWED_ID_TYPES}
                  value={idFile} onChange={setIdFile} />
                <DocUpload label="Face photo — holding your ID"
                  hint="Upload image file only" allowedTypes={ALLOWED_FACE_TYPES}
                  value={faceFile} onChange={setFaceFile} />
                <button onClick={handleVerify} disabled={verifyLoading}
                  className="w-full rounded-full text-sm font-bold text-white transition-all hover:-translate-y-px disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ padding:'13px', background:'linear-gradient(145deg, #0d6da5, #01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)' }}>
                  {verifyLoading
                    ? <><span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting…</>
                    : <><ShieldCheck size={15} /> Submit for verification</>}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Real Re-submit Verification Modal ── */}
        {resubmitProp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 overflow-hidden">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                    <Upload size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Re-submit Property Verification</h3>
                    <p className="text-xs text-slate-500">{propertyLabel(resubmitProp)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseResubmit}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Previous Rejection notice in light red */}
              {resubmitProp.verif_remarks && (
                <div className="mb-5 p-3.5 rounded-xl border border-red-200 bg-red-50 text-red-900 text-xs leading-relaxed">
                  <strong className="block font-bold mb-1">Previous Rejection Reason:</strong>
                  {resubmitProp.verif_remarks}
                </div>
              )}

              {resubmitError && (
                <div className="mb-4 p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{resubmitError}</span>
                </div>
              )}

              {resubmitSuccess && (
                <div className="mb-4 p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{resubmitSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmitResubmission}>
                {/* Document Type */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Document Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={resubmitDocType}
                    onChange={e => setResubmitDocType(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                  >
                    {docTypes.map(dt => (
                      <option key={dt.id || dt.value || dt.name} value={dt.id || dt.value || dt.name}>
                        {dt.name || dt.label || dt.title || dt.id}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Document Upload */}
                <div className="mb-4">
                  <DocUpload
                    label="Upload Ownership Document (PDF, JPG, PNG)"
                    hint="Click or drag new valid document file"
                    allowedTypes={ALLOWED_ID_TYPES}
                    value={resubmitDocFile}
                    onChange={setResubmitDocFile}
                  />
                </div>

                {/* Optional Notes */}
                <div className="mb-6">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Notes for reviewer (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={resubmitNotes}
                    onChange={e => setResubmitNotes(e.target.value)}
                    placeholder="Explain what has been updated, corrected, or clarified..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCloseResubmit}
                    className="flex-1 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resubmitLoading || !resubmitDocFile}
                    className="flex-1 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#01579B] to-[#0d6da5] rounded-xl shadow-md shadow-sky-900/20 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {resubmitLoading ? (
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Upload size={14} /> Submit for Review
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Edit Listing Modal ── */}
        {editListingProp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 overflow-hidden">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-ethio-primary flex items-center justify-center">
                    <Pencil size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Edit Listing Details</h3>
                    <p className="text-xs text-slate-500">{propertyLabel(editListingProp)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseEditListing}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Current Visibility Plan Card */}
              {(() => {
                const curPlan = getListingPlan({ id: editListingProp.listing_id, property: editListingProp.id })
                const isFree = curPlan === 'free'
                return (
                  <div className="mb-5 p-4 rounded-xl border border-sky-100 bg-gradient-to-r from-sky-50/70 to-blue-50/40">
                    <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Current Plan:</span>
                        <PremiumBadge plan={curPlan} size="sm" />
                      </div>
                      {isFree ? (
                        <button
                          type="button"
                          onClick={() => handleUpgradeListing(editListingProp, 'boost')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 shadow-sm transition cursor-pointer"
                        >
                          <Zap size={12} /> Upgrade to Boost
                        </button>
                      ) : curPlan === 'boost' ? (
                        <button
                          type="button"
                          onClick={() => handleUpgradeListing(editListingProp, 'premium')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 shadow-sm transition cursor-pointer"
                        >
                          <Sparkles size={12} /> Upgrade to Premium 💎
                        </button>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {isFree
                        ? 'Your listing currently has free standard visibility. Upgrade to Boost or Premium to get featured on the homepage and rank top in search!'
                        : curPlan === 'boost'
                        ? 'Your listing is Boosted with featured placement and badge in search.'
                        : 'Your listing is Premium Boosted with maximum homepage spotlight priority!'}
                    </p>
                  </div>
                )
              })()}

              {editListingError && (
                <div className="mb-4 p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{editListingError}</span>
                </div>
              )}

              {editListingSuccess && (
                <div className="mb-4 p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{editListingSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSaveEditListing}>
                {/* Price */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Price (ETB{editListingType === 'rent' ? '/month' : ''}) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editListingPrice}
                    onChange={e => setEditListingPrice(e.target.value)}
                    placeholder="e.g. 8500000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white font-semibold"
                  />
                </div>

                {/* Listing Type */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Listing Type
                  </label>
                  <select
                    value={editListingType}
                    onChange={e => setEditListingType(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                  >
                    <option value="sale">For Sale</option>
                    <option value="rent">For Rent</option>
                  </select>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCloseEditListing}
                    className="flex-1 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editListingLoading}
                    className="flex-1 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#01579B] to-[#0d6da5] rounded-xl shadow-md shadow-sky-900/20 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {editListingLoading ? (
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
      <Footer />
    </div>
  )
}

function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="rounded-card-xl border border-dashed py-20 text-center"
      style={{ borderColor:'#D6E8F7', background:'#ffffff' }}>
      <div className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-4"
        style={{ background:'#E3F2FD' }}>
        <Icon size={26} style={{ color:'#01579B' }} />
      </div>
      <p className="text-base font-bold text-ethio-ink mb-1">{title}</p>
      <p className="text-sm text-ethio-muted">{text}</p>
      {children}
    </div>
  )
}