import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight, CheckCircle2, ShieldCheck, UserRound, BadgeCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'

// ── Shared style helpers ──────────────────────────────────────────────────────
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

// ── Plain text field ──────────────────────────────────────────────────────────
function TextField({ type = 'text', value, onChange, placeholder, autoComplete }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        style={{ ...baseInput, padding: '12px 16px' }}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    </div>
  )
}

// ── +251 phone field ──────────────────────────────────────────────────────────
// Fixed +251 prefix badge; user enters only local digits (no leading 0), max 9 digits
function PhoneField({ value, onChange }) {
  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 9)
    onChange(digits)
  }

  return (
    <div style={{ marginBottom: 4 }}>
      <div
        style={{ display: 'flex', alignItems: 'stretch', border: '1.5px solid #D1D5DB', borderRadius: 10, overflow: 'hidden', transition: 'border-color 0.15s, box-shadow 0.15s' }}
        onFocusCapture={e => { e.currentTarget.style.borderColor = '#01579B'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' }}
        onBlurCapture={e  => { e.currentTarget.style.borderColor = '#D1D5DB'; e.currentTarget.style.boxShadow = 'none' }}
      >
        {/* prefix badge */}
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
      <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4, marginBottom: 12, marginLeft: 2 }}>
        Enter without the leading 0 — e.g. 911 234 567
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

// ── Field label ───────────────────────────────────────────────────────────────
function Label({ children, required }) {
  return (
    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
      {children}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}
    </label>
  )
}

// ── Register page ─────────────────────────────────────────────────────────────
export default function Register() {
  const { register, loading } = useAuth()
  const navigate = useNavigate()

  const [name,  setName]  = useState('')
  const [phone, setPhone] = useState('')   // local digits only, no +251
  const [email, setEmail] = useState('')
  const [pw,    setPw]    = useState('')
  const [cpw,   setCpw]   = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!name.trim())    { setError('Full name is required.'); return }
    if (!phone.trim())   { setError('Phone number is required.'); return }
    if (phone.length < 9){ setError('Enter your full 9-digit local number (e.g. 911 234 567).'); return }
    if (pw.length < 6)   { setError('Password must be at least 6 characters.'); return }
    if (pw !== cpw)      { setError("Passwords don't match."); return }

    // Prepend +251 for the backend
    const fullPhone = `+251${phone.trim()}`
    try {
      await register(name.trim(), email.trim(), fullPhone, pw)
      navigate('/profile', { replace: true })
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(41,182,246,0.18),_transparent_30%),linear-gradient(135deg,#eff9ff_0%,#f8fbff_45%,#eef5ff_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[28px] border border-sky-100 bg-white/80 shadow-[0_30px_80px_-30px_rgba(1,87,155,0.28)] backdrop-blur-sm lg:grid-cols-[1.02fr_0.98fr]">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#013d6e] via-[#01579B] to-[#29B6F6] p-8 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.2),_transparent_28%)]" />
          <div className="relative z-10">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/10 backdrop-blur-sm">
                <BadgeCheck size={22} className="text-sky-200" />
              </div>
              <div>
                <p className="text-lg font-black tracking-tight">Ethio Delala</p>
                <p className="text-xs text-sky-100/80">Property made simple</p>
              </div>
            </div>

            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-100">
              <ShieldCheck size={12} className="text-emerald-300" /> Trusted by buyers & renters
            </p>
            <h1 className="max-w-xs text-4xl font-black leading-tight tracking-tight">Create an account and move faster.</h1>
          </div>

          <div className="relative z-10 space-y-3">
            {[
              ['Save homes you love', 'Keep a shortlist of homes you want to revisit.'],
              ['List with confidence', 'Upload your property with guided validation and support.'],
              ['Stay connected', 'Chat and coordinate with agents in one place.'],
            ].map(([title, text]) => (
              <div key={title} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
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
                <p className="text-xs text-gray-500">Property made simple</p>
              </div>
            </div>

            <div className="mb-6">
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
                <UserRound size={12} /> Join today
              </p>
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Create your account</h2>
              <p className="mt-2 text-sm text-slate-600">Browse, save, and list properties all in one place.</p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <Label required>Full name</Label>
                <TextField value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Abebe Kebede" autoComplete="name" />
              </div>

              <div>
                <Label required>Phone number</Label>
                <PhoneField value={phone} onChange={setPhone} />
              </div>

              <div>
                <Label>Email <span style={{ fontSize: 11, fontWeight: 400, color: '#9CA3AF' }}>(optional)</span></Label>
                <TextField type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
              </div>

              <div>
                <Label required>Password</Label>
                <PasswordField value={pw} onChange={e => setPw(e.target.value)} placeholder="At least 6 characters" autoComplete="new-password" />
              </div>

              <div>
                <Label required>Confirm password</Label>
                <PasswordField value={cpw} onChange={e => setCpw(e.target.value)} placeholder="Repeat your password" autoComplete="new-password" />
              </div>

              <button type="submit" disabled={loading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? (
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <>
                    Create account
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[#01579B] hover:text-[#013d6e]">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
