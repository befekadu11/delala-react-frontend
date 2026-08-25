/**
 * planHelper.js — Frontend management & resolution of listing visibility plans.
 *
 * Supported plans:
 *   - 'free':    Standard listing. Defaults to 'published' (live immediately).
 *                Not shown in Featured Listings. Visible in /properties & search.
 *   - 'boost':   Boosted listing. Defaults to 'pending_payment_verification'.
 *                Shown in Featured Listings with "Premium" badge + Zap icon.
 *   - 'premium': Premium Boost. Defaults to 'pending_payment_verification'.
 *                Shown in Featured Listings with "Premium" badge + Diamond icon.
 */

const STORAGE_KEY = 'ethiodelala_listing_plans'

/**
 * Get all stored listing plans from localStorage.
 */
export function getAllListingPlans() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

/**
 * Save a listing's plan ('free' | 'boost' | 'premium') into localStorage.
 */
export function saveListingPlan(listingId, plan) {
  if (!listingId || !plan) return
  try {
    const current = getAllListingPlans()
    current[String(listingId)] = plan
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
  } catch (err) {
    console.warn('[planHelper] Failed to save listing plan:', err)
  }
}

/**
 * Resolve the visibility plan for a given listing.
 * Checks listing object properties, local storage registry, and optional payments array.
 */
export function getListingPlan(listing, payments = []) {
  if (!listing) return 'free'
  const id = String(listing.id ?? listing)

  // 1. Direct explicit property on the listing
  if (listing.plan && (listing.plan === 'boost' || listing.plan === 'premium' || listing.plan === 'free')) {
    return listing.plan
  }

  // 2. Check localStorage registry
  const plans = getAllListingPlans()
  if (plans[id]) {
    return plans[id]
  }

  // Check by linked property id
  const propId = String(listing.property?.id ?? listing.property ?? '')
  if (propId && plans[`prop_${propId}`]) {
    return plans[`prop_${propId}`]
  }

  // 3. Check payments array if provided
  if (Array.isArray(payments) && payments.length > 0) {
    const payment = payments.find(p => String(p.listing?.id ?? p.listing) === id)
    if (payment) {
      // If payment exists and amount/fee indicates premium (>= 5%) or marked premium
      const amount = Number(payment.amount) || 0
      const price  = Number(listing.price) || 0
      if (price > 0 && amount >= Math.round(price * 0.045)) {
        return 'premium'
      }
      return 'boost'
    }
  }

  // 4. Default fallback
  return 'free'
}

/**
 * Returns true if listing is Boosted or Premium Boosted.
 */
export function isBoosted(listing, payments = []) {
  const plan = getListingPlan(listing, payments)
  return plan === 'boost' || plan === 'premium'
}

/**
 * Returns true if listing is Premium Boosted.
 */
export function isPremiumBoosted(listing, payments = []) {
  return getListingPlan(listing, payments) === 'premium'
}
