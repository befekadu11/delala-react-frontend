
import api from './api.js'


export const getPropertyTypes = () =>
  fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/properties/property-types/`)
    .then(r => r.json())
export const getLocations = () =>
  fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/properties/locations/`)
    .then(r => r.json())

export const getDocumentTypes = () =>
  fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/properties/document-types/`)
    .then(r => r.ok ? r.json() : Promise.reject())
    .catch(() => [
      { id: 'ownership', name: 'Ownership Certificate' },
      { id: 'title_deed', name: 'Title Deed' },
      { id: 'sale_agreement', name: 'Sales Agreement' },
      { id: 'power_of_attorney', name: 'Power of Attorney' },
      { id: 'id_card', name: 'National / Kebele ID' },
      { id: 'other', name: 'Other Official Document' },
    ])

export const createProperty = (formData) =>
  api.post('/api/properties/properties/', formData, {
    headers: { 'Content-Type': undefined },
  }).then(r => r.data)

export const updateProperty = (pk, body) => {
  const isFormData = body instanceof FormData
  return api.patch(`/api/properties/properties/${pk}/`, body, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  }).then(r => r.data)
}

export const getMyProperties = () =>
  api.get('/api/properties/properties/').then(r => r.data)

export const getProperty = (pk) =>
  api.get(`/api/properties/properties/${pk}/`).then(r => r.data)

export const deleteProperty = (pk) =>
  api.delete(`/api/properties/properties/${pk}/`).then(r => r.data)

export const getListings = () =>
  api.get('/api/properties/listings/').then(r => r.data)

export const getListing = (pk) =>
  api.get(`/api/properties/listings/${pk}/`).then(r => r.data).catch(err => {
    // If 401 (not authenticated), try plain fetch — backend may allow AllowAny on GET
    if (err?.response?.status === 401) {
      return fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/properties/listings/${pk}/`)
        .then(r => r.ok ? r.json() : Promise.reject(err))
    }
    return Promise.reject(err)
  })


export const getFavorites = () =>
  api.get('/api/properties/favorites/').then(r => r.data)

export const filterOwnFavorites = (favorites, userId) =>
  (Array.isArray(favorites) ? favorites : []).filter(
    (f) => String(f.user?.id ?? f.user) === String(userId)
  )

 
export const addFavorite = (body) =>
  api.post('/api/properties/favorites/', {
    property_listing: body.property_listing,
    user:              body.user,
  }).then(r => r.data)

export const removeFavorite = (pk) =>
  api.delete(`/api/properties/favorites/${pk}/`).then(r => r.data)
export const addPropertyImage = (body) =>
  api.post('/api/properties/images/', body).then(r => r.data)
export const getPropertyImages = () => {
  // Try authenticated first, fall back to plain fetch (AllowAny) if it fails
  return api.get('/api/properties/images/').then(r => r.data).catch(() =>
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/properties/images/`)
      .then(r => r.ok ? r.json() : [])
      .catch(() => [])
  )
}

export const deletePropertyImage = (pk) =>
  api.delete(`/api/properties/images/${pk}/`).then(r => r.data)


export const addPropertyDocument = (body) =>
  api.post('/api/properties/documents/', body).then(r => r.data)

export const getPropertyDocuments = () =>
  api.get('/api/properties/documents/').then(r => r.data)

export const deletePropertyDocument = (pk) =>
  api.delete(`/api/properties/documents/${pk}/`).then(r => r.data)

export const getVerifications = () =>
  api.get('/api/properties/verifications/').then(r => r.data)


export const createListing = (body) =>
  api.post('/api/properties/listings/', body).then(r => r.data)

export const updateListing = (pk, body) =>
  api.patch(`/api/properties/listings/${pk}/`, body).then(r => r.data)

export const deleteListing = (pk) =>
  api.delete(`/api/properties/listings/${pk}/`).then(r => r.data)


export const createPayment = (formData) =>
  api.post('/api/properties/payments/', formData, {
    headers: { 'Content-Type': undefined },  // let browser set multipart boundary
  }).then(r => r.data)

export const getPayments = () =>
  api.get('/api/properties/payments/').then(r => r.data)

export const getPayment = (pk) =>
  api.get(`/api/properties/payments/${pk}/`).then(r => r.data)