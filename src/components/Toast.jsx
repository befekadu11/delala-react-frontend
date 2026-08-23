import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react'

const TOAST_CONFIG = {
  success: {
    icon:    CheckCircle2,
    bg:      '#DCFCE7',
    border:  '#BBF7D0',
    iconClr: '#16A34A',
    textClr: '#14532D',
    barClr:  '#16A34A',
  },
  error: {
    icon:    XCircle,
    bg:      '#FEE2E2',
    border:  '#FCA5A5',
    iconClr: '#DC2626',
    textClr: '#7F1D1D',
    barClr:  '#DC2626',
  },
  warning: {
    icon:    AlertTriangle,
    bg:      '#FEF9C3',
    border:  '#FDE047',
    iconClr: '#D97706',
    textClr: '#78350F',
    barClr:  '#D97706',
  },
  info: {
    icon:    Info,
    bg:      '#DBEAFE',
    border:  '#93C5FD',
    iconClr: '#2563EB',
    textClr: '#1E3A5F',
    barClr:  '#2563EB',
  },
}

export default function ToastContainer({ toasts, removeToast }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        maxWidth: 360,
        width: 'calc(100vw - 48px)',
        pointerEvents: 'none',
      }}>
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onRemove={removeToast} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onRemove }) {
  const cfg  = TOAST_CONFIG[toast.type] || TOAST_CONFIG.info
  const Icon = cfg.icon

  return (
    <div
      onClick={() => onRemove(toast.id)}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        padding: '12px 14px',
        background: cfg.bg,
        border: `1px solid ${cfg.border}`,
        borderRadius: 14,
        boxShadow: '0 8px 24px -6px rgba(0,0,0,0.15), 0 2px 8px -2px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        pointerEvents: 'all',
        animation: 'slideInToast 0.3s cubic-bezier(0.34,1.56,0.64,1) both',
        position: 'relative',
        overflow: 'hidden',
      }}>
      {/* Progress bar */}
      <div style={{
        position: 'absolute',
        bottom: 0, left: 0,
        height: 3,
        background: cfg.barClr,
        borderRadius: '0 0 14px 14px',
        animation: 'toastProgress 4s linear forwards',
        opacity: 0.6,
      }} />

      {/* Icon */}
      <div style={{ flexShrink: 0, marginTop: 1 }}>
        <Icon size={18} style={{ color: cfg.iconClr }} />
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: cfg.textClr, margin: 0 }}>
          {toast.title}
        </p>
        {toast.message && (
          <p style={{ fontSize: 12, color: cfg.textClr, opacity: 0.8, marginTop: 2, lineHeight: 1.45 }}>
            {toast.message}
          </p>
        )}
      </div>

      {/* Dismiss */}
      <button
        onClick={e => { e.stopPropagation(); onRemove(toast.id) }}
        aria-label="Dismiss"
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: cfg.iconClr, opacity: 0.6, padding: 2,
          display: 'flex', alignItems: 'center', flexShrink: 0,
          marginTop: 1,
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = '1'}
        onMouseLeave={e => e.currentTarget.style.opacity = '0.6'}>
        <X size={14} />
      </button>

      <style>{`
        @keyframes slideInToast {
          from { opacity: 0; transform: translateX(24px) scale(0.95); }
          to   { opacity: 1; transform: translateX(0)     scale(1);    }
        }
        @keyframes toastProgress {
          from { width: 100%; }
          to   { width: 0%;   }
        }
      `}</style>
    </div>
  )
}
