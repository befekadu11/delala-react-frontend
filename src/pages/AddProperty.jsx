/**
 * AddProperty.jsx
 *
 * Business rules implemented (from Delala Business Rules doc):
 *  - Rule 4:  Backend derives owner from auth token — never sent from frontend.
 *  - Rule 2:  Location is selected from predefined dropdowns (city → neighborhood).
 *             No free-text city/sub-city/woreda/street fields.
 *  - Rule 3:  Document is REQUIRED on property creation. Cannot be skipped.
 *  - Rule 4:  Property type, location, bedrooms, bathrooms, area, description,
 *             document_type, and property document are the required fields.
 *  - Rule 6:  No listing is created here. Listing is a SEPARATE step after
 *             verification. Price/listing_type are NOT collected here.
 *  - Rule 14: After creation the property enters verification (pending).
 *             User is redirected to /profile to see their pending property.
 *
 * Flow:
 *  1. Upload photos to ImgBB → get permanent URLs
 *  2. Upload document to ImgBB → get permanent URL
 *  3. POST /api/properties/properties/ (no owner, no price, no listing_type)
 *  4. POST /api/properties/images/     for each photo URL
 *  5. POST /api/properties/documents/  for the document URL
 *  6. Navigate to /profile
 */
import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Plus, X, ImageIcon, FileText, AlertCircle, MapPin, Camera, ShieldCheck, FileCheck2, Ruler, Trash2, CheckCircle2 } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import {
  createProperty, updateProperty, getProperty, deleteProperty,
  addPropertyImage, deletePropertyImage, getPropertyImages,
  getPropertyTypes, getLocations, getPropertyDocuments, deletePropertyDocument,
  getDocumentTypes,
} from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { uploadManyToImgBB } from '../utils/imageUpload.js'

// ── Shared style helpers ──────────────────────────────────────────────────────
function Field({ label, required, hint, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
        {label}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}
      </label>
      {children}
      {hint && <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4 }}>{hint}</p>}
    </div>
  )
}

const inp = {
  display: 'block', width: '100%', padding: '10px 14px', fontSize: 14,
  lineHeight: '1.5', color: '#111827', background: '#F0F8FF',
  border: '1.5px solid #B3D9F5', borderRadius: 10, outline: 'none',
  boxSizing: 'border-box', transition: 'border-color 0.15s, box-shadow 0.15s',
}
const onF = (e) => { e.target.style.borderColor = '#01579B'; e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' }
const onB = (e) => { e.target.style.borderColor = '#B3D9F5'; e.target.style.boxShadow = 'none' }

function SectionHead({ title, subtitle, icon: Icon = FileCheck2 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '28px 0 18px' }}>
      <span className="icon-3d" style={{ width: 34, height: 34, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#01579B', flexShrink: 0 }}>
        <Icon size={16} />
      </span>
      <div>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#01579B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{title}</span>
        {subtitle && <p style={{ fontSize: 11, color: '#9CA3AF', margin: '2px 0 0' }}>{subtitle}</p>}
      </div>
      <div style={{ flex: 1, height: 1, background: '#B3D9F5' }} />
    </div>
  )
}

// ── Allowed file types ────────────────────────────────────────────────────────
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_DOC_TYPES   = ['application/pdf', 'image/jpeg', 'image/png']
const PHOTO_ACCEPT = ALLOWED_PHOTO_TYPES.join(',')
const DOC_ACCEPT   = ALLOWED_DOC_TYPES.join(',')

const MIME_LABEL = {
  'image/jpeg': 'JPG', 'image/png': 'PNG',
  'image/webp': 'WebP', 'application/pdf': 'PDF',
}
const fmtAllowed = (types) => types.map(t => MIME_LABEL[t]).join(', ')
const fmtSize = (bytes) => bytes < 1024 * 1024
  ? `${(bytes / 1024).toFixed(0)} KB`
  : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

// ── Multi-photo uploader ──────────────────────────────────────────────────────
function PhotoUploader({ files, onChange }) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [typeErr,  setTypeErr]  = useState('')
  const [previews, setPreviews] = useState([])

  useEffect(() => {
    const urls = files.map(f => URL.createObjectURL(f))
    setPreviews(urls)
    return () => {
      urls.forEach(u => {
        try { URL.revokeObjectURL(u) } catch {}
      })
    }
  }, [files])

  const addFiles = (incoming) => {
    const valid = [], invalid = []
    Array.from(incoming).forEach(f =>
      ALLOWED_PHOTO_TYPES.includes(f.type) ? valid.push(f) : invalid.push(f.name)
    )
    if (invalid.length) setTypeErr(`Rejected: ${invalid.join(', ')} — only ${fmtAllowed(ALLOWED_PHOTO_TYPES)} allowed.`)
    else setTypeErr('')
    if (valid.length) onChange([...files, ...valid])
  }
  const remove     = (i) => onChange(files.filter((_, j) => j !== i))
  const setPrimary = (i) => { const n = [...files]; const [p] = n.splice(i, 1); onChange([p, ...n]) }

  return (
    <div>
      <div onClick={() => inputRef.current?.click()}
        onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        style={{ border: `2px dashed ${dragOver ? '#01579B' : typeErr ? '#FCA5A5' : '#B3D9F5'}`, borderRadius: 14, padding: '28px 16px', textAlign: 'center', cursor: 'pointer', background: dragOver ? '#EBF5FB' : '#F0F8FF', transition: 'all 0.15s', marginBottom: 8 }}>
        <ImageIcon size={28} style={{ color: '#B3D9F5', margin: '0 auto 10px', display: 'block' }} />
        <p style={{ fontSize: 13, color: '#546E7A', margin: '0 0 4px', fontWeight: 600 }}>Click or drag photos here</p>
        <p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>Accepted: {fmtAllowed(ALLOWED_PHOTO_TYPES)} · multiple allowed</p>
        <input ref={inputRef} type="file" accept={PHOTO_ACCEPT} multiple style={{ display: 'none' }} onChange={e => addFiles(e.target.files)} />
      </div>
      {typeErr && <p style={{ fontSize: 12, color: '#DC2626', marginBottom: 8 }}>⚠ {typeErr}</p>}
      {files.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10, marginBottom: 6 }}>
          {files.map((f, i) => (
            <div key={i} style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: i === 0 ? '2.5px solid #01579B' : '1.5px solid #B3D9F5' }}>
              <img src={previews[i] || URL.createObjectURL(f)} alt={f.name} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} />
              {i === 0
                ? <span style={{ position: 'absolute', top: 5, left: 5, padding: '2px 7px', background: '#01579B', color: '#fff', fontSize: 10, fontWeight: 700, borderRadius: 20 }}>Cover</span>
                : <button type="button" onClick={e => { e.stopPropagation(); setPrimary(i) }} style={{ position: 'absolute', top: 5, left: 5, padding: '2px 7px', background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 10, fontWeight: 600, borderRadius: 20, border: 'none', cursor: 'pointer' }}>Set cover</button>}
              <button type="button" onClick={e => { e.stopPropagation(); remove(i) }} style={{ position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: '50%', background: 'rgba(0,0,0,0.55)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                <X size={13} />
              </button>
              <p style={{ fontSize: 10, color: '#374151', padding: '3px 6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0, background: '#fff' }}>{f.name}</p>
            </div>
          ))}
          <div onClick={() => inputRef.current?.click()} style={{ border: '2px dashed #B3D9F5', borderRadius: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', aspectRatio: '4/3', cursor: 'pointer', background: '#F0F8FF', gap: 6, minHeight: 90 }}>
            <Plus size={20} style={{ color: '#B3D9F5' }} />
            <span style={{ fontSize: 11, color: '#9CA3AF' }}>Add more</span>
          </div>
        </div>
      )}
      {files.length > 0 && <p style={{ fontSize: 11, color: '#9CA3AF' }}>{files.length} photo{files.length > 1 ? 's' : ''} · first is cover</p>}
    </div>
  )
}

// ── Single-document uploader ──────────────────────────────────────────────────
// Rule 3 / Rule 4: exactly one ownership document is required.
function DocUploader({ files, onChange }) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [typeErr,  setTypeErr]  = useState('')
  const [preview, setPreview] = useState('')

  useEffect(() => {
    const url = files[0] ? URL.createObjectURL(files[0]) : ''
    setPreview(url)
    return () => {
      if (url) {
        try { URL.revokeObjectURL(url) } catch {}
      }
    }
  }, [files])

  const addFiles = (incoming) => {
    const valid = [], invalid = []
    Array.from(incoming).forEach(f =>
      ALLOWED_DOC_TYPES.includes(f.type) ? valid.push(f) : invalid.push(f.name)
    )
    if (invalid.length) setTypeErr(`Rejected: ${invalid.join(', ')} — only ${fmtAllowed(ALLOWED_DOC_TYPES)} allowed.`)
    else setTypeErr('')
    if (valid.length) onChange([...files, ...valid])
  }
  const remove = (i) => onChange(files.filter((_, j) => j !== i))

  return (
    <div>
      <div onClick={() => inputRef.current?.click()}
        onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        style={{ border: `2px dashed ${dragOver ? '#01579B' : typeErr ? '#FCA5A5' : '#B3D9F5'}`, borderRadius: 14, padding: '28px 16px', textAlign: 'center', cursor: 'pointer', background: dragOver ? '#EBF5FB' : '#F0F8FF', transition: 'all 0.15s', marginBottom: 8 }}>
        <FileText size={28} style={{ color: '#B3D9F5', margin: '0 auto 10px', display: 'block' }} />
        <p style={{ fontSize: 13, color: '#546E7A', margin: '0 0 4px', fontWeight: 600 }}>Click or drag documents here</p>
        <p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>Accepted: {fmtAllowed(ALLOWED_DOC_TYPES)} · title deed, ownership certificate, etc.</p>
        <input ref={inputRef} type="file" accept={DOC_ACCEPT} multiple style={{ display: 'none' }} onChange={e => addFiles(e.target.files)} />
      </div>
      {typeErr && <p style={{ fontSize: 12, color: '#DC2626', marginBottom: 8 }}>⚠ {typeErr}</p>}
      {files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 6 }}>
          {files.map((f, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#fff', border: '1.5px solid #B3D9F5', borderRadius: 10 }}>
              {(f.type === 'image/jpeg' || f.type === 'image/png')
                ? <img src={preview || URL.createObjectURL(f)} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
                : <div style={{ width: 40, height: 40, background: '#FEF2F2', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><span style={{ fontSize: 20 }}>📄</span></div>}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#111827', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</p>
                <p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>{MIME_LABEL[f.type]} · {fmtSize(f.size)}</p>
              </div>
              <button type="button" onClick={() => remove(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 4, display: 'flex', alignItems: 'center', flexShrink: 0 }}><X size={16} /></button>
            </div>
          ))}
        </div>
      )}
      {files.length > 0 && <p style={{ fontSize: 11, color: '#9CA3AF' }}>{files.length} document{files.length > 1 ? 's' : ''} attached</p>}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
const EMPTY = {
  propertyType: '', bedrooms: '', bathrooms: '',
  size: '', description: '', locationId: '',
}

export default function AddProperty() {
  const { user }     = useAuth()
  const navigate     = useNavigate()
  const [searchParams] = useSearchParams()
  const editId       = searchParams.get('edit') || null
  const isEdit       = !!editId

  const [form,        setForm]       = useState(EMPTY)
  const [photos,      setPhotos]     = useState([])
  const [docs,        setDocs]       = useState([])
  const [existingImages, setExistingImages] = useState([])
  const [existingDocument, setExistingDocument] = useState(null)
  const [documentType, setDocumentType] = useState('ownership')
  const [docTypes,     setDocTypes]     = useState([
    { id: 'ownership',         name: 'Ownership Certificate' },
    { id: 'title_deed',        name: 'Title Deed' },
    { id: 'sale_agreement',    name: 'Sales Agreement' },
    { id: 'power_of_attorney', name: 'Power of Attorney' },
    { id: 'id_card',           name: 'National / Kebele ID' },
    { id: 'other',             name: 'Other Official Document' },
  ])
  const [error,       setError]      = useState('')
  const [saving,      setSaving]     = useState(false)
  const [uploadStep,  setUploadStep] = useState('')
  const [propTypes,   setPropTypes]  = useState([])
  const [locations,   setLocations]  = useState([])

  // 4-level location cascade state
  const [selCity,         setSelCity]         = useState('')
  const [selSubCity,      setSelSubCity]      = useState('')
  const [selWoreda,       setSelWoreda]       = useState('')
  const [selNeighborhood,  setSelNeighborhood] = useState('')

  // Delete / Sold / Rented modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteReason,    setDeleteReason]    = useState('sold')
  const [deleting,        setDeleting]        = useState(false)
  const [deleteError,     setDeleteError]     = useState('')

  const handleDeleteProperty = async () => {
    if (!editId) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteProperty(editId)
      navigate('/profile', { state: { deletedProperty: true, deletedReason: deleteReason } })
    } catch (err) {
      setDeleteError(parseDRFError(err) || 'Failed to delete property.')
      setDeleting(false)
    }
  }

  useEffect(() => {
    getPropertyTypes().then(setPropTypes).catch(() => {})
    getLocations().then(setLocations).catch(() => {})
    getDocumentTypes().then(dt => {
      if (Array.isArray(dt) && dt.length > 0) setDocTypes(dt)
    }).catch(() => {})
  }, [])

  // When editing, load existing property data, images, and documents.
  // Fetch locations in the same Promise.all so we can immediately resolve
  // the location id → { city, sub_city, woreda, neighborhood } without
  // the race condition that caused the cascade to appear empty.
  useEffect(() => {
    if (!editId) return
    Promise.all([
      getProperty(editId),
      getPropertyImages(),
      getPropertyDocuments(),
      getLocations(),           // always fetch fresh so cross-reference works
    ]).then(([p, images, docs, locs]) => {
      setForm({
        propertyType: String(p.property_type?.id || p.property_type || ''),
        bedrooms:     String(p.bedrooms  ?? ''),
        bathrooms:    String(p.bathrooms ?? ''),
        size:         String(p.area_sqm  ?? ''),
        description:  p.description  || '',
        locationId:   String(p.location?.id || p.location || ''),
      })

      // p.location may be a bare id (integer) or a nested object depending
      // on the serializer. Resolve to the full Location row either way.
      let loc = {}
      if (typeof p.location === 'object' && p.location !== null) {
        loc = p.location
      } else if (p.location && Array.isArray(locs)) {
        // bare id — look up in the locations list
        const found = locs.find(l => String(l.id) === String(p.location))
        if (found) loc = found
      }

      // Update the locations state so the dropdowns populate
      if (Array.isArray(locs) && locs.length > 0) setLocations(locs)

      // Apply cascade values immediately — locations are now loaded
      setSelCity(loc.city         || '')
      setSelSubCity(loc.sub_city  || '')
      setSelWoreda(loc.woreda    ? String(loc.woreda) : '')
      setSelNeighborhood(loc.neighborhood || '')

      const myImages = (Array.isArray(images) ? images : [])
        .filter(img => String(img.property) === String(p.id) || String(img.property?.id) === String(p.id))
      setExistingImages(myImages)
      const myDocs = (Array.isArray(docs) ? docs : [])
        .filter(d => String(d.property) === String(p.id) || String(d.property?.id) === String(p.id))
      setExistingDocument(myDocs[0] || null)
      if (myDocs[0]?.document_type) setDocumentType(myDocs[0].document_type)
    }).catch(() => {})
  }, [editId])

  const upd = (field) => (e) => setForm(p => ({ ...p, [field]: e.target.value }))

  // ── Cascade-derived option lists ──────────────────────────────────────────
  const cities = [...new Set(locations.map(l => l.city).filter(Boolean))].sort()

  const subCities = [...new Set(
    locations
      .filter(l => !selCity || l.city === selCity)
      .map(l => l.sub_city)
      .filter(Boolean)
  )].sort()

  const woredas = [...new Set(
    locations
      .filter(l => (!selCity || l.city === selCity) && (!selSubCity || l.sub_city === selSubCity))
      .map(l => l.woreda ? String(l.woreda) : '')
      .filter(Boolean)
  )].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b))

  const neighborhoods = [...new Set(
    locations
      .filter(l =>
        (!selCity    || l.city     === selCity)    &&
        (!selSubCity || l.sub_city === selSubCity) &&
        (!selWoreda  || selWoreda  === 'custom' || String(l.woreda) === selWoreda)
      )
      .map(l => l.neighborhood)
      .filter(Boolean)
  )].sort()

  // Resolve locationId: find the best-matching location row from the cascade
  // selections, then store its id in form.locationId.
  const resolveLocationId = (city, subCity, woreda, neighborhood) => {
    const effectiveWoreda = woreda || ''
    const match =
      locations.find(l =>
        l.city === city &&
        l.sub_city === subCity &&
        String(l.woreda) === String(effectiveWoreda) &&
        l.neighborhood === neighborhood
      ) ||
      locations.find(l =>
        l.city === city &&
        l.sub_city === subCity &&
        String(l.woreda) === String(effectiveWoreda)
      ) ||
      locations.find(l =>
        l.city === city && l.sub_city === subCity
      ) ||
      locations.find(l => l.city === city)
    return match ? String(match.id) : ''
  }

  // Handlers that cascade-reset downstream selections
  const handleCityChange = (city) => {
    setSelCity(city)
    setSelSubCity(''); setSelWoreda(''); setSelNeighborhood('')
    setForm(p => ({ ...p, locationId: '' }))
  }
  const handleSubCityChange = (sc) => {
    setSelSubCity(sc)
    setSelWoreda(''); setSelNeighborhood('')
    setForm(p => ({ ...p, locationId: resolveLocationId(selCity, sc, '', '') }))
  }
  const handleWoRedaChange = (w) => {
    setSelWoreda(w)
    setForm(p => ({ ...p, locationId: resolveLocationId(selCity, selSubCity, w, selNeighborhood) }))
  }
  const handleNeighborhoodChange = (n) => {
    setSelNeighborhood(n)
    setForm(p => ({ ...p, locationId: resolveLocationId(selCity, selSubCity, selWoreda, n) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    // ── Validation ────────────────────────────────────────────────────────────
    if (!form.propertyType)    { setError('Property type is required.');  return }
    if (!selCity)              { setError('Please select a city.');        return }
    if (!selSubCity)           { setError('Please select a sub-city.');    return }
    if (!selWoreda.trim())     { setError('Please enter the woreda number.'); return }
    if (!selNeighborhood.trim()) { setError('Please enter the neighborhood.'); return }
    if (!form.description.trim()) { setError('Description is required.'); return }
    if (!isEdit && photos.length === 0) { setError('At least one property photo is required.'); return }
    if (!isEdit && docs.length === 0 && !existingDocument) { setError('An ownership document is required.'); return }
    if (form.bedrooms === '') { setError('Bedrooms is required.'); return }
    if (form.bathrooms === '') { setError('Bathrooms is required.'); return }
    if (form.size === '') { setError('Area is required.'); return }

    // If no locationId was resolved (backend has no matching row), we still
    // need to send something. Fall back to the first location matching city+subcity.
    if (!form.locationId) {
      const fallback = locations.find(l =>
        l.city === selCity && l.sub_city === selSubCity
      ) || locations.find(l => l.city === selCity)
      if (!fallback) { setError('No matching location found. Please contact support.'); return }
      setForm(p => ({ ...p, locationId: String(fallback.id) }))
    }

    setError('')
    setSaving(true)

    // Resolve the final locationId synchronously (state update above may not have flushed)
    const effectiveWoreda = selWoreda.trim()
    let finalLocationId = form.locationId
    if (!finalLocationId) {
      const fallback =
        locations.find(l => l.city === selCity && l.sub_city === selSubCity && String(l.woreda) === String(effectiveWoreda)) ||
        locations.find(l => l.city === selCity && l.sub_city === selSubCity) ||
        locations.find(l => l.city === selCity)
      finalLocationId = fallback ? String(fallback.id) : ''
    }

    try {
      // ── Step 1: upload photos to ImgBB to get permanent URLs ─────────────
      let photoUrls = []
      if (photos.length > 0) {
        setUploadStep(`Uploading photos… (0 / ${photos.length})`)
        photoUrls = await uploadManyToImgBB(photos, (done, total) =>
          setUploadStep(`Uploading photos… (${done} / ${total})`)
        )
      }

      // ── Step 2: create property with document file as multipart/form-data ─
      // Rule 4: the backend creates Property + PropertyDocument + Verification
      // atomically in one POST. The document file must be included here.
      // document_type and document (File) are required fields on the same endpoint.
      setUploadStep('Saving property…')

      const fd = new FormData()
      fd.append('property_type', form.propertyType)   // int FK
      fd.append('location',      finalLocationId)      // int FK
      fd.append('bedrooms',      Number(form.bedrooms)  || 0)
      fd.append('bathrooms',     Number(form.bathrooms) || 0)
      fd.append('area_sqm',      Number(form.size)      || 0)
      fd.append('description',   form.description || '')
      if (docs.length > 0) {
        fd.append('document_type', documentType)
        fd.append('document', docs[0])
      }
      // If there are additional documents, we'll attach them after via addPropertyDocument
      // (using the same pattern — first is required, extras are supplementary)

      let savedProperty
      if (isEdit) {
        // On edit: if the user hasn't picked a new document, send JSON only
        // (the backend requires document fields only on creation, not update).
        // If a new document WAS picked, send as multipart so the file is included.
        if (docs.length > 0) {
          savedProperty = await updateProperty(editId, fd)
          try {
            const resubMap = JSON.parse(localStorage.getItem('ethiodelala_resubmitted_props') || '{}')
            resubMap[String(editId)] = {
              status: 'pending',
              resubmittedAt: new Date().toISOString(),
            }
            localStorage.setItem('ethiodelala_resubmitted_props', JSON.stringify(resubMap))
          } catch {}
        } else {
          // Send only the non-file fields as JSON — avoids triggering the
          // backend's required=True validation on document/document_type
          savedProperty = await updateProperty(editId, {
            property_type: form.propertyType,
            location:      finalLocationId,
            bedrooms:      Number(form.bedrooms)  || 0,
            bathrooms:     Number(form.bathrooms) || 0,
            area_sqm:      Number(form.size)      || 0,
            description:   form.description || '',
          })
        }
      } else {
        savedProperty = await createProperty(fd)
      }

      // ── Step 3: attach photo URLs to the saved property ──────────────────
      if (photoUrls.length > 0 && savedProperty?.id) {
        setUploadStep('Attaching photos…')
        await Promise.allSettled(
          photoUrls.map((url, i) => addPropertyImage({
            property:   savedProperty.id,
            image_url:  url,
            is_primary: i === 0,
          }))
        )
      }

      // ── Step 4: extra documents are already handled by the atomic POST ────
      // docs[0] was sent with the property creation via FormData.
      // Additional docs (docs[1..n]) — skip for now; the backend's atomic
      // endpoint only accepts one document per property creation request.
      // TODO: attach extras via a separate multipart POST to /api/properties/documents/
      //       once the endpoint's exact multipart field names are confirmed.

      // Rule 14: redirect to profile
      navigate('/profile', { state: isEdit ? { editedProperty: true } : { newProperty: true } })
    } catch (err) {
      const msg = parseDRFError(err) || err?.message || 'Something went wrong.'
      console.error('[AddProperty] submit error:', err?.response?.status, err?.response?.data)
      setError(msg)
    } finally {
      setSaving(false)
      setUploadStep('')
    }
  }

  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f3faff_0%,#ffffff_220px)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <button type="button" onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-sky-200 hover:text-sky-700">
            <ArrowLeft size={15} /> Back
          </button>
          <div>
            <p className="mb-1 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-sky-700">
              <ShieldCheck size={13} /> Property verification
            </p>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              {isEdit ? 'Edit property' : 'Add new property'}
            </h1>
          </div>
        </div>

        {/* Lifecycle info banner */}
        {!isEdit && (
          <div className="mb-6 flex gap-3 rounded-2xl border border-sky-100 bg-sky-50 p-4">
            <AlertCircle size={20} className="shrink-0 text-sky-700 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-sky-900">Verification process</p>
              <p className="mt-1 text-sm leading-relaxed text-sky-800">
                Submit your property details and ownership document for review. Once approved, you can create listings and set pricing.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="glass rounded-[28px] border border-white/80 p-5 shadow-premium sm:p-8">
          <SectionHead title="Property details" subtitle="Tell buyers what makes this place distinctive" icon={Ruler} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Field label="Property type" required>
              <select value={form.propertyType} onChange={upd('propertyType')} style={inp} onFocus={onF} onBlur={onB}>
                <option value="">Select…</option>
                {propTypes.length > 0
                  ? propTypes.map(pt => <option key={pt.id} value={pt.id}>{pt.name}</option>)
                  : <>
                      <option value="apartment">Apartment</option>
                      <option value="house">House</option>
                      <option value="villa">Villa</option>
                      <option value="condo">Condo</option>
                      <option value="commercial">Commercial</option>
                      <option value="land">Land</option>
                    </>}
              </select>
            </Field>
            <Field label="Bedrooms" required>
              <input type="number" min="0" required value={form.bedrooms} onChange={upd('bedrooms')}
                placeholder="0" style={inp} onFocus={onF} onBlur={onB} />
            </Field>
            <Field label="Bathrooms" required>
              <input type="number" min="0" required value={form.bathrooms} onChange={upd('bathrooms')}
                placeholder="0" style={inp} onFocus={onF} onBlur={onB} />
            </Field>
          </div>

          <Field label="Area (m²)" required>
            <input type="number" min="1" required value={form.size} onChange={upd('size')}
              placeholder="e.g. 120" style={inp} onFocus={onF} onBlur={onB} />
          </Field>

          {/* Rule 2: Location from predefined list — 4-level cascade */}
          <SectionHead title="Location" subtitle="Select city, sub-city, woreda, and neighborhood" icon={MapPin} />

          {/* Row 1: City */}
          <Field label="City / Region" required>
            <select value={selCity} onChange={e => handleCityChange(e.target.value)}
              style={inp} onFocus={onF} onBlur={onB}>
              <option value="">Select city…</option>
              {cities.length > 0
                ? cities.map(c => <option key={c} value={c}>{c}</option>)
                : ['Addis Ababa','Adama','Bahir Dar','Hawassa','Dire Dawa','Mekelle','Gondar','Jimma']
                    .map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>

          {/* Row 2: Sub-city */}
          <Field label="Sub-city" required>
            <select value={selSubCity} onChange={e => handleSubCityChange(e.target.value)}
              style={{ ...inp, opacity: selCity ? 1 : 0.5 }} onFocus={onF} onBlur={onB}
              disabled={!selCity}>
              <option value="">Select sub-city…</option>
              {subCities.map(sc => <option key={sc} value={sc}>{sc}</option>)}
            </select>
          </Field>

          {/* Row 3: Woreda */}
          <Field label="Woreda" required>
            <input
              type="text"
              value={selWoreda}
              onChange={e => handleWoRedaChange(e.target.value)}
              placeholder="e.g. 05"
              style={{ ...inp, opacity: selSubCity ? 1 : 0.5 }}
              onFocus={onF} onBlur={onB}
              disabled={!selSubCity}
            />
          </Field>

          {/* Row 4: Neighborhood */}
          <Field label="Neighborhood" required>
            <input
              type="text"
              value={selNeighborhood}
              onChange={e => handleNeighborhoodChange(e.target.value)}
              placeholder="e.g. Bole Michael"
              style={{ ...inp, opacity: selSubCity ? 1 : 0.5 }}
              onFocus={onF} onBlur={onB}
              disabled={!selSubCity}
            />
          </Field>

          {/* Show resolved location id for debugging — hidden in production */}
          {form.locationId && (
            <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: -8, marginBottom: 12 }}>
              Location ID: {form.locationId}
            </p>
          )}

          {/* Existing photos on edit */}
          {isEdit && existingImages.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Existing photos</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
                {existingImages.map(img => (
                  <div key={img.id} style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1.5px solid #B3D9F5' }}>
                    <img src={img.image_url} alt="" style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} />
                    <button type="button" onClick={async () => {
                      try { await deletePropertyImage(img.id) } catch {}
                      setExistingImages(prev => prev.filter(i => i.id !== img.id))
                    }} style={{ position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: '50%', background: 'rgba(0,0,0,0.55)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Description — required per Rule 4 */}
          <SectionHead title="Description" subtitle="Required" icon={FileText} />
          <Field label="Property description" required>
            <textarea value={form.description} onChange={upd('description')} rows={3}
              placeholder="Describe the property — features, condition, nearby landmarks…"
              style={{ ...inp, resize: 'vertical', minHeight: 80 }} onFocus={onF} onBlur={onB} />
          </Field>

          {/* Photos */}
          <SectionHead title="Property photos" subtitle="Required — interior and exterior shots" icon={Camera} />
          <Field label="Photos" required hint="First photo becomes the cover image">
            <PhotoUploader files={photos} onChange={setPhotos} />
          </Field>

          {/* Ownership document — Rule 3: REQUIRED */}
          <SectionHead title="Ownership document" subtitle="Required for verification — title deed, ownership certificate, etc." icon={ShieldCheck} />
          <div style={{ display: 'flex', gap: 10, padding: '12px 14px', background: '#FFFBEB', border: '1.5px solid #FDE68A', borderRadius: 10, marginBottom: 14 }}>
            <span style={{ fontSize: 16, flexShrink: 0 }}>🔒</span>
            <p style={{ fontSize: 12, color: '#92400E', margin: 0, lineHeight: 1.6 }}>
              Documents are <strong>private</strong> and only visible to staff reviewers.
              They are not shown to the public. The property cannot enter verification without a document.
            </p>
          </div>

          {/* Existing document on edit */}
          {isEdit && existingDocument && docs.length === 0 && (
            <div style={{ marginBottom: 14, padding: '12px 14px', background: '#EBF5FB', border: '1.5px solid #B3D9F5', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileText size={18} style={{ color: '#01579B', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#111827', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Existing document attached</p>
                <p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>Type: {existingDocument.document_type || 'Unknown'}</p>
              </div>
              <button type="button" onClick={async () => {
                if (existingDocument.id) {
                  try { await deletePropertyDocument(existingDocument.id) } catch {}
                  setExistingDocument(null)
                }
              }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#DC2626', padding: 4, display: 'flex', alignItems: 'center' }}>
                <X size={16} />
              </button>
            </div>
          )}

          <Field label="Document type">
            <select value={documentType} onChange={e => setDocumentType(e.target.value)} style={inp} onFocus={onF} onBlur={onB}>
              {docTypes.map(dt => (
                <option key={dt.id || dt.value || dt.code || dt.name} value={dt.id || dt.value || dt.code || dt.name}>
                  {dt.name || dt.label || dt.title || dt.id}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Ownership document" required hint="PDF, JPG, or PNG — title deed, owner certificate, etc.">
            <DocUploader files={docs} onChange={setDocs} />
          </Field>

          <div className="mt-8 flex justify-center">
            <button type="submit" disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70">
              {saving
                ? <>
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    {uploadStep || 'Saving…'}
                  </>
                : isEdit ? 'Save changes' : 'Submit for verification'}
            </button>
          </div>
        </form>

        {/* Danger Zone / Remove Property for Sold or Rented properties */}
        {isEdit && (
          <div className="mt-8 rounded-[24px] border border-red-200 bg-red-50/60 p-6 sm:p-7 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-red-900 flex items-center gap-2">
                  <Trash2 size={17} className="text-red-600" /> Remove or Close Property
                </h3>
                <p className="mt-1 text-xs text-red-700/80 leading-relaxed max-w-xl">
                  Has this property been <strong>sold</strong> or <strong>rented out</strong>? You can remove it to take down its listings and stop incoming messages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-300 bg-white px-5 py-2.5 text-xs font-bold text-red-600 shadow-sm hover:bg-red-600 hover:text-white transition shrink-0">
                <Trash2 size={14} /> Delete property
              </button>
            </div>
          </div>
        )}

        {/* Delete / Sold Confirmation Modal */}
        {deleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center text-red-600 mb-4">
                <Trash2 size={24} />
              </div>
              <h2 className="text-lg font-black text-slate-900 mb-1">Remove Property</h2>
              <p className="text-xs text-slate-500 mb-4">
                Choose the reason for removing this property. This action will permanently remove the property record and any associated listings.
              </p>

              {deleteError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {deleteError}
                </div>
              )}

              <div className="space-y-2 mb-6">
                {[
                  { id: 'sold', label: 'Property Sold', desc: 'Successfully sold to a buyer' },
                  { id: 'rented', label: 'Property Rented', desc: 'Successfully leased to a tenant' },
                  { id: 'delete', label: 'No longer available / Delete', desc: 'Remove property completely from platform' },
                ].map(r => (
                  <label key={r.id} className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition"
                    style={{
                      borderColor: deleteReason === r.id ? '#01579B' : '#E2E8F0',
                      background: deleteReason === r.id ? '#F0F9FF' : '#FFFFFF',
                    }}>
                    <input
                      type="radio"
                      name="deleteReason"
                      value={r.id}
                      checked={deleteReason === r.id}
                      onChange={() => setDeleteReason(r.id)}
                      className="text-[#01579B]"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{r.label}</p>
                      <p className="text-[11px] text-slate-500">{r.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  disabled={deleting}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteProperty}
                  disabled={deleting}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-md shadow-red-500/20 hover:bg-red-700 transition disabled:opacity-50">
                  {deleting ? (
                    <><span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Removing…</>
                  ) : (
                    <><Trash2 size={13} /> Confirm &amp; Delete</>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
