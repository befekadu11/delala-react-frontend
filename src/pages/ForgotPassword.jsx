import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft, CheckCircle, Phone, KeyRound, Lock, ShieldCheck, ArrowRight } from 'lucide-react'
import Logo from '../components/Logo.jsx'

/* ── Shared stable input ─────────────────────── */
function Field({ type = 'text', value, onChange, placeholder, autoComplete, disabled }) {
  const [show, setShow] = useState(false)
  const isPw = type === 'password'
  return (
    <div style={{ position: 'relative', marginBottom: 12 }}>
      <input
        type={isPw ? (show ? 'text' : 'password') : type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        style={{
          display: 'block', width: '100%',
          padding: '11px 44px 11px 16px',
          fontSize: 14, lineHeight: '1.5',
          color: '#111827', background: disabled ? '#F9FAFB' : '#fff',
          border: '1.5px solid #D1D5DB', borderRadius: 10,
          outline: 'none', boxSizing: 'border-box',
          transition: 'border-color 0.15s, box-shadow 0.15s',
        }}
        onFocus={e => { if (!disabled) { e.target.style.borderColor = '#01579B'; e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' } }}
        onBlur={e  => { e.target.style.borderColor = '#D1D5DB'; e.target.style.boxShadow = 'none' }}
      />
      {isPw && (
        <button type="button" onClick={() => setShow(v => !v)}
          aria-label={show ? 'Hide' : 'Show'}
          style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#9CA3AF', padding:2, display:'flex', alignItems:'center' }}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      )}
    </div>
  )
}

/* ── +251 phone field ────────────────────────── */
// Fixed country-code badge; user enters only the 9 local digits (no leading 0)
function PhoneField({ value, onChange, disabled }) {
  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 9)
    onChange(digits)
  }
  return (
    <div style={{ marginBottom: 12 }}>
      <div
        style={{
          display: 'flex', alignItems: 'stretch',
          border: '1.5px solid #D1D5DB', borderRadius: 10,
          overflow: 'hidden', transition: 'border-color 0.15s, box-shadow 0.15s',
          background: disabled ? '#F9FAFB' : '#fff',
        }}
        onFocusCapture={e => { if (!disabled) { e.currentTarget.style.borderColor = '#01579B'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' } }}
        onBlurCapture={e  => { e.currentTarget.style.borderColor = '#D1D5DB'; e.currentTarget.style.boxShadow = 'none' }}
      >
        {/* +251 badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px', background: '#F8FAFC', borderRight: '1.5px solid #D1D5DB', whiteSpace: 'nowrap', flexShrink: 0 }}>
          <span style={{ fontSize: 16, lineHeight: 1 }}>🇪🇹</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#374151' }}>+251</span>
        </div>
        {/* digit-only input */}
        <input
          type="tel"
          inputMode="numeric"
          value={value}
          onChange={handleChange}
          placeholder="911 234 567"
          autoComplete="tel-national"
          disabled={disabled}
          style={{
            flex: 1, border: 'none', outline: 'none', boxShadow: 'none',
            padding: '11px 14px', fontSize: 14, lineHeight: '1.5',
            color: '#111827', background: 'transparent', boxSizing: 'border-box',
          }}
        />
      </div>
      <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4, marginLeft: 2 }}>
        Enter without the leading 0 — e.g. 911 234 567
      </p>
    </div>
  )
}

/* ── OTP boxes ───────────────────────────────── */
function OtpInput({ value, onChange }) {
  const refs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()]
  const digits = value.split('').concat(Array(6).fill('')).slice(0, 6)

  const handleKey = (i, e) => {
    if (e.key === 'Backspace') {
      const next = digits.map((d, j) => j === i ? '' : d).join('')
      onChange(next)
      if (i > 0 && !digits[i]) refs[i - 1].current?.focus()
    }
  }

  const handleChange = (i, e) => {
    const char = e.target.value.replace(/\D/g, '').slice(-1)
    const next = digits.map((d, j) => j === i ? char : d).join('')
    onChange(next)
    if (char && i < 5) refs[i + 1].current?.focus()
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    onChange(pasted.padEnd(6, '').slice(0, 6))
    refs[Math.min(pasted.length, 5)].current?.focus()
    e.preventDefault()
  }

  return (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', margin: '20px 0' }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={refs[i]}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          onChange={e => handleChange(i, e)}
          onKeyDown={e => handleKey(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          aria-label={`OTP digit ${i + 1}`}
          style={{
            width: 48, height: 52,
            textAlign: 'center', fontSize: 22, fontWeight: 700,
            color: '#111827', background: d ? '#EBF5FB' : '#F9FAFB',
            border: `2px solid ${d ? '#01579B' : '#D1D5DB'}`,
            borderRadius: 12, outline: 'none',
            transition: 'border-color 0.15s, background 0.15s',
          }}
          onFocus={e => { e.target.style.borderColor = '#01579B'; e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' }}
          onBlur={e  => { e.target.style.borderColor = d ? '#01579B' : '#D1D5DB'; e.target.style.boxShadow = 'none' }}
        />
      ))}
    </div>
  )
}

/* ── Progress steps ──────────────────────────── */
function Steps({ current }) {
  const steps = [
    { n: 1, label: 'Phone', icon: Phone   },
    { n: 2, label: 'Verify', icon: KeyRound },
    { n: 3, label: 'Reset', icon: Lock    },
  ]
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, marginBottom: 28 }}>
      {steps.map((s, idx) => {
        const done    = current > s.n
        const active  = current === s.n
        const Icon    = s.icon
        return (
          <div key={s.n} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: done ? '#01579B' : active ? '#EBF5FB' : '#F3F4F6',
                border: `2px solid ${done || active ? '#01579B' : '#E5E7EB'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}>
                {done
                  ? <CheckCircle size={18} style={{ color: '#fff' }} />
                  : <Icon size={16} style={{ color: active ? '#01579B' : '#9CA3AF' }} />
                }
              </div>
              <span style={{ fontSize: 11, fontWeight: 600, color: active ? '#01579B' : done ? '#374151' : '#9CA3AF' }}>
                {s.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div style={{
                width: 48, height: 2, margin: '0 4px',
                background: done ? '#01579B' : '#E5E7EB',
                marginBottom: 18, transition: 'background 0.3s',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ── Main page ───────────────────────────────── */
export default function ForgotPassword() {
  const navigate = useNavigate()

  const [step,     setStep]     = useState(1)   // 1 | 2 | 3
  const [phone,    setPhone]    = useState('')   // local digits only (no +251, no leading 0)
  const [otp,      setOtp]      = useState('')
  const [newPw,    setNewPw]    = useState('')
  const [confirmPw,setConfirmPw]= useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [resendSec,setResendSec]= useState(0)
  const timerRef = useRef(null)

  // Countdown for resend
  useEffect(() => {
    if (resendSec > 0) {
      timerRef.current = setTimeout(() => setResendSec(s => s - 1), 1000)
    }
    return () => clearTimeout(timerRef.current)
  }, [resendSec])

  const startResendTimer = () => setResendSec(60)

  /* Step 1 — send OTP */
  const handleSendOtp = async (e) => {
    e.preventDefault()
    setError('')
    if (!phone.trim())    { setError('Enter your phone number.'); return }
    if (phone.length < 9) { setError('Enter your full 9-digit local number (e.g. 911 234 567).'); return }
    setLoading(true)
    // TODO: call real OTP endpoint — POST /api/accounts/password-reset/ with { phone_number: `+251${phone}` }
    await new Promise(r => setTimeout(r, 1200))
    setLoading(false)
    setStep(2)
    startResendTimer()
  }

  /* Step 2 — verify OTP */
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    if (otp.replace(/\D/g, '').length < 6) { setError('Enter the 6-digit code.'); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 1000))
    setLoading(false)
    // Mock: accept any 6-digit OTP
    setStep(3)
  }

  /* Step 2 — resend */
  const handleResend = async () => {
    if (resendSec > 0) return
    setLoading(true)
    await new Promise(r => setTimeout(r, 800))
    setLoading(false)
    setOtp('')
    startResendTimer()
  }

  /* Step 3 — reset password */
  const handleReset = async (e) => {
    e.preventDefault()
    setError('')
    if (newPw.length < 6)         { setError('Password must be at least 6 characters.'); return }
    if (newPw !== confirmPw)       { setError("Passwords don't match."); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 1200))
    setLoading(false)
    setStep(4) // success
  }

  const cardStyle = {
    width: '100%', maxWidth: 400,
    background: '#fff', border: '1px solid #E5E7EB',
    borderRadius: 20, padding: '36px 32px 28px',
    boxShadow: '0 8px 40px rgba(1,87,155,0.10)',
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(41,182,246,0.18),_transparent_32%),linear-gradient(135deg,#eff9ff_0%,#f8fbff_45%,#eef5ff_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-[28px] border border-sky-100 bg-white/80 p-5 shadow-[0_30px_80px_-30px_rgba(1,87,155,0.28)] backdrop-blur-sm sm:p-7">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 ring-1 ring-sky-100">
            <Logo size={36} />
          </div>
          <div>
            <p className="text-lg font-black text-[#01579B]">Ethio Delala</p>
            <p className="text-xs text-slate-500">Find your home</p>
          </div>
        </div>

        {step < 4 && (
          <div className="mb-7">
            <div className="mb-5 flex items-center justify-center gap-4">
              {[
                { n: 1, icon: Phone, label: 'Phone' },
                { n: 2, icon: KeyRound, label: 'Verify' },
                { n: 3, icon: Lock, label: 'Reset' },
              ].map((s, idx) => {
                const done = step > s.n
                const active = step === s.n
                const Icon = s.icon
                return (
                  <div key={s.n} className="flex items-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${done ? 'border-[#01579B] bg-[#01579B] text-white' : active ? 'border-sky-200 bg-sky-50 text-[#01579B]' : 'border-slate-200 bg-slate-50 text-slate-400'}`}>
                        <Icon size={16} />
                      </div>
                      <span className={`text-[10px] font-semibold ${active ? 'text-[#01579B]' : done ? 'text-slate-600' : 'text-slate-400'}`}>{s.label}</span>
                    </div>
                    {idx < 2 && <div className={`mx-2 h-0.5 w-8 ${done ? 'bg-[#01579B]' : 'bg-slate-200'}`} />}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === 1 && (
          <>
            <div className="mb-6">
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
                <ShieldCheck size={12} /> Reset access
              </p>
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Forgot your password?</h2>
              <p className="mt-2 text-sm text-slate-600">Enter your registered number and we’ll send a secure verification code.</p>
            </div>

            <form onSubmit={handleSendOtp} noValidate className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Phone number <span className="text-red-500">*</span></label>
                <PhoneField value={phone} onChange={setPhone} />
              </div>
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? <Spinner /> : <>Send verification code <ArrowRight size={16} /></>}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-800">
                <ArrowLeft size={14} /> Back to sign in
              </Link>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="mb-6">
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Verify your code</h2>
              <p className="mt-2 text-sm text-slate-600">A 6-digit code was sent to <span className="font-bold text-[#01579B]">+251{phone}</span></p>
            </div>

            <button type="button" onClick={() => { setStep(1); setOtp(''); setError('') }} className="mb-4 text-xs font-medium text-slate-500 underline hover:text-slate-700">
              Change number
            </button>

            <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
              <OtpInput value={otp} onChange={setOtp} />
              <button type="submit" disabled={loading || otp.replace(/\D/g,'').length < 6} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? <Spinner /> : 'Verify code'}
              </button>
            </form>

            <div className="mt-5 text-center">
              {resendSec > 0 ? (
                <p className="text-sm text-slate-500">Resend code in <strong className="text-slate-700">{resendSec}s</strong></p>
              ) : (
                <button type="button" onClick={handleResend} className="text-sm font-semibold text-sky-700 hover:text-sky-800">
                  Didn’t receive a code? Resend
                </button>
              )}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="mb-6">
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Create new password</h2>
              <p className="mt-2 text-sm text-slate-600">Choose a strong password to secure your account.</p>
            </div>

            <form onSubmit={handleReset} noValidate className="space-y-4">
              <Field type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="New password (min. 6 chars)" autoComplete="new-password" />
              <Field type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Confirm new password" autoComplete="new-password" />

              {newPw.length > 0 && (
                <div className="space-y-2">
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                    <div className={`h-full rounded-full transition-all ${newPw.length < 6 ? 'bg-red-500 w-[25%]' : newPw.length < 10 ? 'bg-amber-500 w-[60%]' : 'bg-emerald-500 w-full'}`} />
                  </div>
                  <p className="text-[11px] text-slate-500">{newPw.length < 6 ? 'Weak — add more characters' : newPw.length < 10 ? 'Fair — getting better' : '✓ Strong password'}</p>
                </div>
              )}

              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? <Spinner /> : 'Reset password'}
              </button>
            </form>
          </>
        )}

        {step === 4 && (
          <div className="text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle size={32} className="text-emerald-600" />
            </div>
            <h2 className="text-3xl font-black tracking-tight text-slate-900">Password reset!</h2>
            <p className="mt-2 text-sm text-slate-600">Your password has been updated. You can now sign in with your new password.</p>
            <Link to="/login" className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl">
              Sign in now <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

/* ── Helpers ─────────────────────────────────── */
function submitBtnStyle(disabled) {
  return {
    display: 'block', width: '100%', padding: '12px 16px',
    background: disabled ? '#9CA3AF' : '#01579B',
    color: '#fff', fontWeight: 700, fontSize: 15,
    border: 'none', borderRadius: 10,
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'background 0.15s', boxSizing: 'border-box',
  }
}

function Spinner() {
  return (
    <span style={{ display:'inline-block', width:18, height:18, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin 0.7s linear infinite', verticalAlign:'middle' }} />
  )
}
