import LoadingSpinner from './LoadingSpinner.jsx'

/**
 * Reusable button with iOS-style premium styling.
 * Variants: primary | secondary | outline | ghost | danger
 * Sizes:    sm | md (default) | lg
 */
export default function Button({
  type      = 'button',
  variant   = 'primary',
  size      = 'md',
  loading   = false,
  disabled  = false,
  fullWidth = false,
  onClick,
  className = '',
  children,
}) {
  const base = [
    'inline-flex items-center justify-center gap-2',
    'font-bold rounded-full border transition-all duration-200',
    'relative overflow-hidden select-none',
    'disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none',
    fullWidth ? 'w-full' : '',
  ].join(' ')

  const sizes = {
    sm: 'text-xs px-4 py-2',
    md: 'text-sm px-5 py-3',
    lg: 'text-base px-6 py-3.5',
  }

  const variants = {
    primary: [
      'text-white border-transparent btn-shine',
      'hover:-translate-y-px active:translate-y-0 active:scale-[0.98]',
    ].join(' '),
    secondary: [
      'bg-white text-ethio-primary border-ethio-border',
      'hover:bg-ethio-tint hover:border-ethio-primary/30 hover:-translate-y-px',
      'active:translate-y-0 active:scale-[0.98]',
    ].join(' '),
    outline: [
      'bg-transparent text-ethio-primary border-ethio-primary/30',
      'hover:bg-ethio-tint hover:border-ethio-primary/50 hover:-translate-y-px',
      'active:translate-y-0',
    ].join(' '),
    ghost: [
      'bg-transparent text-ethio-muted border-transparent',
      'hover:bg-ethio-tint hover:text-ethio-primary',
      'active:scale-[0.97]',
    ].join(' '),
    danger: [
      'text-white border-transparent btn-shine',
      'hover:-translate-y-px active:translate-y-0 active:scale-[0.98]',
    ].join(' '),
  }

  /* Inline gradient styles — applied via style prop to avoid Tailwind purge issues */
  const variantStyles = {
    primary: {
      background: 'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)',
      boxShadow: '0 4px 14px -4px rgba(1,87,155,0.45), inset 0 1px 0 rgba(255,255,255,0.15)',
    },
    secondary: {},
    outline: {},
    ghost: {},
    danger: {
      background: 'linear-gradient(145deg, #DC2626 0%, #991B1B 100%)',
      boxShadow: '0 4px 14px -4px rgba(220,38,38,0.45), inset 0 1px 0 rgba(255,255,255,0.15)',
    },
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      style={variantStyles[variant]}>
      {loading ? <LoadingSpinner size={size === 'sm' ? 12 : 16} color="#ffffff" /> : children}
    </button>
  )
}
