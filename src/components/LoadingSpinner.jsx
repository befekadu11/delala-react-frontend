/**
 * LoadingSpinner — used inside Button and standalone loading states.
 * Kept compatible with auth.css .spinner class for backward compat.
 */
export default function LoadingSpinner({ size = 20, color = 'currentColor', className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        border: `2.5px solid ${color}33`,
        borderTopColor: color,
        animation: 'spin 0.7s linear infinite',
        flexShrink: 0,
      }}
    />
  )
}
