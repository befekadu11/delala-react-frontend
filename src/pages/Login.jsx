import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight, CheckCircle2, ShieldCheck, Smartphone, LockKeyhole } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'

// ── Shared input style helpers ──────────────────────────────────────────────
const baseInput = {
  display: 'block', width: '100%',
  fontSize: 14, lineHeight: '1.5',
  color: '#111827', background: '#fff',
  border: '1.5px solid #D1D5DB', borderRadius: 10,
  outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s, box-shadow 0.15s',
}
const onFocus = e => { e.target.style.borderColor = '#01579B'; e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' }
const onBlur  = e => { e.target.style.borderColor = '#D1D5DB'; e.target.style.boxShadow = 'none' }

// ── +251 phone field ─────────────────────────────────────────────────────────
// Shows a fixed "+251" badge; user types only the local digits (e.g. 911234567)
function PhoneField({ value, onChange }) {
  const handleChange = (e) => {
    // Allow only digits, max 9 digits (Ethiopian local number without leading 0)
    const digits = e.target.value.replace(/\D/g, '').slice(0, 9)
    onChange(digits)
  }

  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'stretch', border: '1.5px solid #D1D5DB', borderRadius: 10, overflow: 'hidden', transition: 'border-color 0.15s, box-shadow 0.15s' }}
        onFocusCapture={e => { e.currentTarget.style.borderColor = '#01579B'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' }}
        onBlurCapture={e  => { e.currentTarget.style.borderColor = '#D1D5DB'; e.currentTarget.style.boxShadow = 'none' }}
      >
        {/* +251 badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px', background: '#F8FAFC', borderRight: '1.5px solid #D1D5DB', whiteSpace: 'nowrap', flexShrink: 0 }}>
          <span style={{ fontSize: 16, lineHeight: 1 }}>🇪🇹</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#374151' }}>+251</span>
        </div>
        {/* digit input */}
        <input
          type="tel"
          inputMode="numeric"
          value={value}
          onChange={handleChange}
          placeholder="911 234 567"
          autoComplete="tel-national"
          style={{ ...baseInput, border: 'none', borderRadius: 0, padding: '12px 14px', flex: 1, outline: 'none', boxShadow: 'none' }}
        />
      </div>
      <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4, marginLeft: 2 }}>
        Enter your number without the leading 0 (e.g. 911 234 567)
      </p>
    </div>
  )
}

// ── Password field ────────────────────────────────────────────────────────────
function PasswordField({ value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ position: 'relative' }}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          style={{ ...baseInput, padding: '12px 44px 12px 16px' }}
          onFocus={onFocus}
          onBlur={onBlur}
        />
        <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? 'Hide password' : 'Show password'}
          style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 2, display: 'flex', alignItems: 'center' }}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  )
}

// ── Login page ────────────────────────────────────────────────────────────────
export default function Login() {
  const { login, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from     = location.state?.from || null

  const passedPhone = location.state?.phone || ''
  const initialLocalPhone = passedPhone.startsWith('+251') ? passedPhone.slice(4) : passedPhone

  const [phone,    setPhone]    = useState(initialLocalPhone)
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [success,  setSuccess]  = useState(location.state?.message || location.state?.successMessage || '')

  const isUnverifiedError = error && (
    error.toLowerCase().includes('verif') ||
    error.toLowerCase().includes('otp') ||
    error.toLowerCase().includes('phone number is not verified')
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!phone.trim())    { setError('Phone number is required.'); return }
    if (phone.length < 9) { setError('Enter your full 9-digit local number (e.g. 911 234 567).'); return }
    if (!password.trim()) { setError('Password is required.');     return }

    // Send full international format to the backend
    const fullPhone = `+251${phone.trim()}`
    try {
      await login(fullPhone, password)
      navigate(from || '/profile', { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(41,182,246,0.16),_transparent_32%),linear-gradient(135deg,#eff8ff_0%,#f8fbff_50%,#edf6ff_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[28px] border border-sky-100 bg-white/80 shadow-[0_30px_80px_-30px_rgba(1,87,155,0.28)] backdrop-blur-sm lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#013d6e] via-[#01579B] to-[#29B6F6] p-8 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.28),_transparent_28%)]" />
          <div className="relative z-10">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-2xl bg-white/10 p-2 shadow-lg shadow-sky-900/20 backdrop-blur-sm ring-1 ring-white/10">
                <Logo size={28} variant="white" />
              </div>
              <div>
                <p className="text-lg font-black tracking-tight">Ethio Delala</p>
                <p className="text-xs text-sky-100/80">Find your home</p>
              </div>
            </div>

            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-sky-100">
              <ShieldCheck size={14} className="text-emerald-300" />
              Trusted property marketplace
            </div>

            <h1 className="max-w-xs text-4xl font-black leading-tight tracking-tight">
              Welcome back to simpler home hunting.
            </h1>
          </div>

          <div className="relative z-10 space-y-4">
            {[
              ['Verified listings', 'Browse homes and rentals vetted by trusted sellers.'],
              ['Secure access', 'Your account and inbox stay protected and private.'],
              ['Fast response', 'Connect with sellers in just a few taps.'],
            ].map(([title, text]) => (
              <div key={title} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
                <CheckCircle2 size={18} className="mt-0.5 text-emerald-300" />
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-sky-100/80">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <div className="flex items-center justify-center p-6 sm:p-8 lg:p-10">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <Logo size={42} />
              <div>
                <p className="text-lg font-black text-ethio-primary">Ethio Delala</p>
                <p className="text-xs text-gray-500">Find your home</p>
              </div>
            </div>
 
            <div className="mb-6">
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
                <Smartphone size={12} /> Secure login
              </p>
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Welcome back</h2>
              <p className="mt-2 text-sm text-slate-600">Sign in to continue managing listings, saved homes, and conversations.</p>
            </div>

            {/* Success Banner */}
            {success && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
                <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0 text-emerald-600" />
                <span>{success}</span>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <p>{error}</p>
                {isUnverifiedError && (
                  <Link
                    to="/verify-otp"
                    state={{ phone: `+251${phone.trim()}` }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#01579B] underline hover:text-[#013d6e]"
                  >
                    Verify your phone number now <ArrowRight size={12} />
                  </Link>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Phone number <span className="text-red-500">*</span>
                </label>
                <PhoneField value={phone} onChange={setPhone} />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password <span className="text-red-500">*</span>
                </label>
                <PasswordField value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" autoComplete="current-password" />
              </div>

              <button type="submit" disabled={loading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? (
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <>
                    Log in
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link to="/forgot-password" className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-800">
                <LockKeyhole size={14} /> Forgot password?
              </Link>
              <p className="mt-4 text-sm text-slate-600">
                Don’t have an account?{' '}
                <Link to="/register" className="font-bold text-[#01579B] hover:text-[#013d6e]">Sign Up</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
