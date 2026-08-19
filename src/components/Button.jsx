import LoadingSpinner from './LoadingSpinner.jsx'

export default function Button({
  type = 'button',
  variant = 'primary',
  loading = false,
  disabled = false,
  onClick,
  className = '',
  children,
}) {
  const base =
    'w-full flex items-center justify-center gap-2 px-4 py-[13px] font-bold text-[15px] rounded-[999px] border transition-all relative overflow-hidden btn-shine'

  const variants = {
    primary:
      'bg-gradient-to-r from-ethio-primary to-ethio-primary-light text-white border-transparent hover:from-ethio-primary-dark hover:to-ethio-primary hover:-translate-y-px hover:shadow-[0_10px_24px_-8px_rgba(1,87,155,0.55)] disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none',
    outline:
      'bg-white text-ethio-primary border-ethio-primary/25 hover:bg-ethio-tint hover:-translate-y-px',
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {loading ? (
        <LoadingSpinner size={16} color="#ffffff" />
      ) : (
        children
      )}
    </button>
  )
}
