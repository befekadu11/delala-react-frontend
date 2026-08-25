import { Zap, Gem } from 'lucide-react'
import { getListingPlan } from '../utils/planHelper.js'

/**
 * PremiumBadge component.
 *
 * Rules:
 *  - 'boost':   Icon + "Premium"
 *  - 'premium': "Premium" + Diamond icon (<Gem />)
 *  - 'free':    Renders nothing
 */
export default function PremiumBadge({ property, plan: explicitPlan, className = '', style = {} }) {
  const plan = explicitPlan || (property ? getListingPlan(property) : null)

  if (!plan || plan === 'free') return null

  if (plan === 'premium') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white ${className}`}
        style={{
          background: 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)',
          boxShadow: '0 2px 10px rgba(124,58,237,0.4)',
          border: '1px solid rgba(255,255,255,0.25)',
          ...style,
        }}>
        <span>Premium</span>
        <Gem size={11} className="text-amber-300 fill-amber-300" />
      </span>
    )
  }

  if (plan === 'boost') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white ${className}`}
        style={{
          background: 'linear-gradient(135deg, #01579B 0%, #0288D1 100%)',
          boxShadow: '0 2px 10px rgba(1,87,155,0.4)',
          border: '1px solid rgba(255,255,255,0.2)',
          ...style,
        }}>
        <Zap size={11} className="text-sky-300 fill-sky-300" />
        <span>Premium</span>
      </span>
    )
  }

  return null
}
