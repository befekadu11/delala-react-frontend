/**
 * propertyService.js
 *
 * Wraps every /api/properties/ endpoint.
 * All field names match Django serializers exactly.
 *
 * ⚠️  MISSING BACKEND FEATURES (do not invent endpoints):
 *   - No filter params on GET /listings/ (no ?listing_type=, ?owner=, ?location=, ?q=)
 *     → Filtering is done client-side after fetching all listings.
 *   - No filter params on GET /favorites/ (no ?user=)
 *     → All favorites are fetched and filtered client-side.
 *   - No file upload endpoint. PropertyImage stores image_url (URLField).
 *     → Image upload is not supported until backend adds media handling.
 */
import api from './api.js'

// ── Property Types ────────────────────────────────────────────────────────────
// GET /api/properties/property-types/   AllowAny
// Returns: [{ id, name }]
// Uses plain fetch (no auth header) so a stale/missing token never blocks it.
export const getPropertyTypes = () =>
  fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/properties/property-types/`)
    .then(r => r.json())

// ── Locations ────────────────────────────────────────────────────────────────
// GET /api/properties/locations/   AllowAny
// Returns: [{ id, city, sub_city, woreda, neighborhood, latitude, longitude }]
// Uses plain fetch (no auth header) so a stale/missing token never blocks it.
export const getLocations = () =>
  fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/properties/locations/`)
    .then(r => r.json())

// ── Document Types ───────────────────────────────────────────────────────────
// GET /api/properties/document-types/ or standard backend choices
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

// ── Properties (auth required) ───────────────────────────────────────────────
// POST /api/properties/properties/   IsAuthenticated
// The backend creates Property + PropertyDocument + PropertyVerification atomically.
// Rule 4: must be sent as multipart/form-data because the document is a FileField.
// Fields: property_type (int), location (int), bedrooms, bathrooms, area_sqm,
//         description, document_type (str), document (File)
// Rule 4: owner is set server-side — NEVER include owner in the request.
export const createProperty = (formData) =>
  // NOTE: do NOT set Content-Type here. Multipart requests need a boundary
  // (e.g. multipart/form-data; boundary=----abc123) that only the browser
  // can generate correctly. Setting the header manually without one causes
  // Django to reject the request. Passing FormData with no Content-Type
  // override lets the browser set it (and the boundary) automatically.
  api.post('/api/properties/properties/', formData, {
    headers: { 'Content-Type': undefined },
  }).then(r => r.data)

// PATCH /api/properties/properties/<pk>/   IsAuthenticated
// Can be JSON for non-file fields; use multipart only when updating the document file.
export const updateProperty = (pk, body) => {
  const isFormData = body instanceof FormData
  return api.patch(`/api/properties/properties/${pk}/`, body, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  }).then(r => r.data)
}

// GET /api/properties/properties/   IsAuthenticated (returns ALL properties — no owner filter)
// ⚠️  No ?owner= filter — client must filter by owner id from response
export const getMyProperties = () =>
  api.get('/api/properties/properties/').then(r => r.data)

// GET /api/properties/properties/<pk>/   IsAuthenticated
export const getProperty = (pk) =>
  api.get(`/api/properties/properties/${pk}/`).then(r => r.data)

// DELETE /api/properties/properties/<pk>/   IsAuthenticated
export const deleteProperty = (pk) =>
  api.delete(`/api/properties/properties/${pk}/`).then(r => r.data)

// ── Property Listings (public read) ──────────────────────────────────────────
// GET /api/properties/listings/   IsAuthenticated (backend has not set AllowAny yet)
// ⚠️  No filter params — all client-side filtering
export const getListings = () =>
  api.get('/api/properties/listings/').then(r => r.data)

// GET /api/properties/listings/<pk>/   IsAuthenticated
export const getListing = (pk) =>
  api.get(`/api/properties/listings/${pk}/`).then(r => r.data)

// ── Favorites ────────────────────────────────────────────────────────────────
// GET /api/properties/favorites/   IsAuthenticated
// ⚠️  Returns ALL favorites for ALL users — the backend has no ?user= filter.
//     Every caller MUST filter the result down to the current user's own
//     favorites before using it (see filterOwnFavorites below).
export const getFavorites = () =>
  api.get('/api/properties/favorites/').then(r => r.data)

// Helper: filter a raw /favorites/ response down to those owned by `userId`.
// Use this in every place that calls getFavorites().
export const filterOwnFavorites = (favorites, userId) =>
  (Array.isArray(favorites) ? favorites : []).filter(
    (f) => String(f.user?.id ?? f.user) === String(userId)
  )

// POST /api/properties/favorites/   IsAuthenticated
// Body: { property_listing, user }
// Favorite.id is a DB-generated auto-increment PK — never send an id.
// ⚠️ WORKAROUND: the backend's FavoriteSerializer currently requires `user`
//     on the request body instead of setting it server-side from the auth
//     token. Until the backend is fixed to set it from request.user in
//     perform_create(), we must pass it explicitly here.
//     ⚠️ SECURITY: this means a client can currently spoof `user` — fix the
//     backend serializer (make `user` read_only, set it in perform_create)
//     and then remove the `user` param below.
// The model also has a UniqueConstraint(user, property_listing) — POSTing a
// favorite that already exists for this user returns a 400, not a 500.
export const addFavorite = (body) =>
  api.post('/api/properties/favorites/', {
    property_listing: body.property_listing,
    user:              body.user,
  }).then(r => r.data)

// DELETE /api/properties/favorites/<pk>/   IsAuthenticated
export const removeFavorite = (pk) =>
  api.delete(`/api/properties/favorites/${pk}/`).then(r => r.data)

// ── Property Images ───────────────────────────────────────────────────────────
// POST /api/properties/images/   IsAuthenticated
// Body: { id, property, image_url, is_primary }
// ⚠️  image_url is a URLField — no binary upload supported
export const addPropertyImage = (body) =>
  api.post('/api/properties/images/', body).then(r => r.data)

// GET /api/properties/images/   IsAuthenticated
// Returns: [{ id, property, image_url, is_primary, created_at }, ...] for ALL
// images across all properties — no ?property= filter confirmed, so the
// caller must filter/match by property id client-side (same pattern as
// getVerifications()). The "Property List" response does NOT nest images —
// GET /api/properties/images/   IsAuthenticated
// Returns: [{ id, property, image_url, is_primary, created_at }]
export const getPropertyImages = () =>
  api.get('/api/properties/images/').then(r => r.data)

// DELETE /api/properties/images/<pk>/   IsAuthenticated
export const deletePropertyImage = (pk) =>
  api.delete(`/api/properties/images/${pk}/`).then(r => r.data)

// ── Property Documents ────────────────────────────────────────────────────────
// POST /api/properties/documents/   IsAuthenticated
// Body: { id, property, document_type, document_url }
// ⚠️  document_url is a URLField — no binary upload supported
export const addPropertyDocument = (body) =>
  api.post('/api/properties/documents/', body).then(r => r.data)

// GET /api/properties/documents/   IsAuthenticated
export const getPropertyDocuments = () =>
  api.get('/api/properties/documents/').then(r => r.data)

// DELETE /api/properties/documents/<pk>/   IsAuthenticated
export const deletePropertyDocument = (pk) =>
  api.delete(`/api/properties/documents/${pk}/`).then(r => r.data)

// ── Property Verifications ────────────────────────────────────────────────────
// GET /api/properties/verifications/   IsAuthenticated
// Returns: [{ id, property, status, verified_by, verified_at, remarks, created_at }]
// status values: 'pending' | 'verified' | 'rejected'
// Rule 5: only staff can change status. Users can only read their own property's status.
// Rule 6: a property must be 'verified' before a listing can be created for it.
export const getVerifications = () =>
  api.get('/api/properties/verifications/').then(r => r.data)

// ── Listings — create (owner-only, verified properties only) ──────────────────
// POST /api/properties/listings/   IsAuthenticated
// The backend enforces that the property is verified before allowing listing creation.
// Body: { id, property, title, listing_type, price, currency, price_period, status }
// Rule 6: frontend must only offer this flow when verification status === 'verified'
export const createListing = (body) =>
  api.post('/api/properties/listings/', body).then(r => r.data)

// PATCH /api/properties/listings/<pk>/   IsAuthenticated
export const updateListing = (pk, body) =>
  api.patch(`/api/properties/listings/${pk}/`, body).then(r => r.data)

// DELETE /api/properties/listings/<pk>/   IsAuthenticated
export const deleteListing = (pk) =>
  api.delete(`/api/properties/listings/${pk}/`).then(r => r.data)

// ── Payments ──────────────────────────────────────────────────────────────────
// POST /api/properties/payments/   IsAuthenticated
// Fields:
//   listing              — FK id of the PropertyListing
//   amount               — decimal string, ETB amount sent
//   user                 — FK id of the current user (backend requires it explicitly)
//   payment_provider     — 'Telebirr' | 'CBE' | 'Awash' etc.
//   payment_method       — 'Mobile Money' | 'Bank Transfer'
//   screenshot           — File (image of transfer confirmation)
//   transaction_reference — optional free-text reference number
// status defaults to 'pending' — backend controls approval.
export const createPayment = (formData) =>
  api.post('/api/properties/payments/', formData, {
    headers: { 'Content-Type': undefined },  // let browser set multipart boundary
  }).then(r => r.data)

// GET /api/properties/payments/   IsAuthenticated
export const getPayments = () =>
  api.get('/api/properties/payments/').then(r => r.data)

// GET /api/properties/payments/<pk>/   IsAuthenticated
export const getPayment = (pk) =>
  api.get(`/api/properties/payments/${pk}/`).then(r => r.data)