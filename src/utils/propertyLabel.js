/**
 * propertyLabel.js
 *
 * The Property model has no title field on the backend, and Listing.title
 * isn't guaranteed to be a readable label (some listings were created with
 * just the raw property id, or no title at all). To keep the UI consistent
 * everywhere a property/listing is shown, always build the display label
 * client-side from type + address instead of trusting the stored title.
 *
 * Accepts either a Listing (with a nested `property`) or a Property directly,
 * and any of the normalise() shapes used across the app (p.type/p.loc,
 * p.property_type/p.location, etc).
 *
 * property_type/location often come back from the backend as bare FK IDs
 * rather than expanded {id, name} objects. Pass typeMap/locMap (built from
 * getPropertyTypes()/getLocations(), keyed by id → name) to resolve those
 * IDs — otherwise a raw ID falls through and gets displayed as-is.
 */
export function propertyLabel(p, typeMap = {}, locMap = {}) {
  if (!p) return 'Property'
  const prop = p.property && typeof p.property === 'object' ? p.property : p
  const loc  = prop.location && typeof prop.location === 'object' ? prop.location : {}

  const type =
    prop.property_type?.name ||
    (typeof prop.property_type === 'string' ? prop.property_type : '') ||
    typeMap[prop.property_type] ||
    p.type || prop.type || ''

  const address =
    loc.neighborhood || loc.sub_city ||
    locMap[prop.location] ||
    p.loc || prop.loc || ''

  if (type && address) return `${type} in ${address}`
  if (type)             return type
  if (address)          return `Property in ${address}`
  return 'Property'
}
