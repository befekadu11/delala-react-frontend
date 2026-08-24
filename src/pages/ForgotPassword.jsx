import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Eye, EyeOff, ArrowLeft, CheckCircle, Phone, KeyRound,
  Lock, ShieldCheck, ArrowRight, RefreshCw, Check
} from 'lucide-react'
import api, { parseDRFError } from '../services/api.js'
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
function OtpInput({ value, onChange, disabled }) {
  const refs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()]
  const safeVal = String(value || '')
  const digits = safeVal.split('').concat(Array(6).fill('')).slice(0, 6)

  const handleKey = (i, e) => {
    if (e.key === 'Backspace') {
      if (!digits[i] && i > 0) {
        refs[i - 1].current?.focus()
      }
      const next = digits.map((d, j) => j === i ? '' : d).join('')
      onChange(next)
    } else if (e.key === 'ArrowLeft' && i > 0) {
      refs[i - 1].current?.focus()
    } else if (e.key === 'ArrowRight' && i < 5) {
      refs[i + 1].current?.focus()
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
    if (pasted) {
      onChange(pasted)
      const targetIdx = Math.min(pasted.length, 5)
      refs[targetIdx].current?.focus()
    }
    e.preventDefault()
  }

  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', margin: '20px 0' }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={refs[i]}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={d}
          disabled={disabled}
          onChange={e => handleChange(i, e)}
          onKeyDown={e => handleKey(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          aria-label={`OTP digit ${i + 1}`}
          style={{
            width: 46, height: 50,
            textAlign: 'center', fontSize: 20, fontWeight: 700,
            color: '#111827', background: d ? '#EBF5FB' : '#F9FAFB',
            border: `2px solid ${d ? '#01579B' : '#D1D5DB'}`,
            borderRadius: 12, outline: 'none',
            transition: 'border-color 0.15s, background 0.15s',
          }}
          onFocus={e => { e.target.style.borderColor = '#01579B'; e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)'; e.target.select() }}
          onBlur={e  => { e.target.style.borderColor = d ? '#01579B' : '#D1D5DB'; e.target.style.boxShadow = 'none' }}
        />
      ))}
    </div>
  )
}

/* ── Main page ───────────────────────────────── */
export default function ForgotPassword() {
  const navigate = useNavigate()

  const [step,      setStep]      = useState(1)   // 1: Phone | 2: Verify | 3: Reset | 4: Done
  const [phone,     setPhone]     = useState('')   // local digits only (no +251, no leading 0)
  const [otp,       setOtp]       = useState('')
  const [devOtp,    setDevOtp]    = useState('')
  const [newPw,     setNewPw]     = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [loading,   setLoading]   = useState(false)
  const [resending, setResending] = useState(false)
  const [error,     setError]     = useState('')
  const [info,      setInfo]      = useState('')
  const [resendSec, setResendSec] = useState(0)
  const timerRef = useRef(null)

  // Countdown for resend
  useEffect(() => {
    if (resendSec > 0) {
      timerRef.current = setTimeout(() => setResendSec(s => s - 1), 1000)
    }
    return () => clearTimeout(timerRef.current)
  }, [resendSec])

  const startResendTimer = (sec = 60) => setResendSec(sec)

  /* Step 1 — Send Password Reset OTP */
  const handleSendOtp = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (!phone.trim())    { setError('Enter your phone number.'); return }
    if (phone.length < 9) { setError('Enter your full 9-digit local number (e.g. 911 234 567).'); return }

    const fullPhone = `+251${phone.trim()}`
    setLoading(true)
    try {
      const { data } = await api.post('/api/accounts/forgot-password/', {
        phone_number: fullPhone,
      })
      console.log('[Auth] Forgot password response:', data)

      const returnedOtp = data?.otp || data?.code || data?.verification_code || data?.data?.otp || data?.data?.code
      if (returnedOtp) {
        setDevOtp(String(returnedOtp))
        setOtp(String(returnedOtp))
      }

      setInfo(data?.message || 'Verification code sent successfully.')
      setStep(2)
      startResendTimer(60)
    } catch (err) {
      console.error('[Auth] Forgot password error:', err)
      setError(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }

  /* Step 2 — Verify Reset OTP */
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    const cleanOtp = otp.replace(/\D/g, '')
    if (cleanOtp.length < 6) { setError('Enter the full 6-digit code.'); return }

    const fullPhone = `+251${phone.trim()}`
    setLoading(true)
    try {
      const { data } = await api.post('/api/accounts/verify-reset-otp/', {
        phone_number: fullPhone,
        code: cleanOtp,
      })
      console.log('[Auth] Verify reset OTP response:', data)
      setInfo(data?.message || 'Code verified successfully.')
      setStep(3)
    } catch (err) {
      console.error('[Auth] Verify reset OTP error:', err)
      setError(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }

  /* Step 2 — Resend Reset OTP */
  const handleResend = async () => {
    if (resendSec > 0 || resending) return
    setError('')
    setInfo('')

    const fullPhone = `+251${phone.trim()}`
    setResending(true)
    try {
      const { data } = await api.post('/api/accounts/forgot-password/', {
        phone_number: fullPhone,
      })
      console.log('[Auth] Resend forgot password response:', data)

      const returnedOtp = data?.otp || data?.code || data?.verification_code || data?.data?.otp || data?.data?.code
      if (returnedOtp) {
        setDevOtp(String(returnedOtp))
        setOtp(String(returnedOtp))
      }

      setInfo(data?.message || 'A new verification code has been sent.')
      startResendTimer(60)
    } catch (err) {
      console.error('[Auth] Resend error:', err)
      setError(parseDRFError(err))
    } finally {
      setResending(false)
    }
  }

  /* Step 3 — Reset Password */
  const handleReset = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (newPw.length < 6)   { setError('Password must be at least 6 characters.'); return }
    if (newPw !== confirmPw) { setError("Passwords don't match."); return }

    const fullPhone = `+251${phone.trim()}`
    const cleanOtp = otp.replace(/\D/g, '')

    setLoading(true)
    try {
      const { data } = await api.post('/api/accounts/reset-password/', {
        phone_number: fullPhone,
        code: cleanOtp,
        otp: cleanOtp,
        new_password: newPw,
        password: newPw,
        confirm_password: confirmPw,
        confirm_new_password: confirmPw,
        password2: confirmPw,
      })
      console.log('[Auth] Reset password response:', data)
      setStep(4) // success
    } catch (err) {
      console.error('[Auth] Reset password error:', err)
      setError(parseDRFError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(41,182,246,0.18),_transparent_32%),linear-gradient(135deg,#eff9ff_0%,#f8fbff_45%,#eef5ff_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-[28px] border border-sky-100 bg-white/80 p-5 shadow-[0_30px_80px_-30px_rgba(1,87,155,0.28)] backdrop-blur-sm sm:p-7">
        
        {/* Header */}
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 ring-1 ring-sky-100">
            <Logo size={36} />
          </div>
          <div>
            <p className="text-lg font-black text-[#01579B]">Ethio Delala</p>
            <p className="text-xs text-slate-500">Find your home</p>
          </div>
        </div>

        {/* Step Progress Indicators */}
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

        {/* Error Alert */}
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Info Banner */}
        {info && !error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-sm text-sky-800">
            <Check size={16} className="mt-0.5 flex-shrink-0 text-[#01579B]" />
            <span>{info}</span>
          </div>
        )}

        {/* Step 1: Enter Phone Number */}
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
                <PhoneField value={phone} onChange={setPhone} disabled={loading} />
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

        {/* Step 2: Verify OTP */}
        {step === 2 && (
          <>
            <div className="mb-6">
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Verify your code</h2>
              <p className="mt-2 text-sm text-slate-600">A 6-digit code was sent to <span className="font-bold text-[#01579B]">+251{phone}</span></p>
            </div>

            {/* Dev/MVP helper banner */}
            {devOtp && (
              <div className="mb-4 flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/80 p-3 text-xs text-sky-800">
                <div className="flex items-center gap-2">
                  <KeyRound size={15} className="text-[#01579B] flex-shrink-0" />
                  <span>
                    MVP Dev Code: <strong className="font-mono text-sm tracking-wider text-[#01579B]">{devOtp}</strong>
                  </span>
                </div>
                {otp !== devOtp && (
                  <button
                    type="button"
                    onClick={() => setOtp(devOtp)}
                    className="rounded-lg bg-[#01579B] px-2.5 py-1 text-[11px] font-bold text-white shadow hover:bg-[#014175] transition"
                  >
                    Use Code
                  </button>
                )}
              </div>
            )}

            <button type="button" onClick={() => { setStep(1); setOtp(''); setError(''); setInfo('') }} className="mb-4 text-xs font-medium text-slate-500 underline hover:text-slate-700">
              Change number
            </button>

            <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
              <OtpInput value={otp} onChange={setOtp} disabled={loading} />
              <button type="submit" disabled={loading || otp.replace(/\D/g,'').length < 6} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? <Spinner /> : 'Verify code'}
              </button>
            </form>

            <div className="mt-5 text-center">
              {resendSec > 0 ? (
                <p className="text-sm text-slate-500">Resend code in <strong className="text-slate-700">{resendSec}s</strong></p>
              ) : (
                <button type="button" onClick={handleResend} disabled={resending || loading} className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800 disabled:opacity-50">
                  <RefreshCw size={13} className={resending ? 'animate-spin' : ''} />
                  {resending ? 'Sending…' : 'Didn’t receive a code? Resend'}
                </button>
              )}
            </div>
          </>
        )}

        {/* Step 3: Create New Password */}
        {step === 3 && (
          <>
            <div className="mb-6">
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Create new password</h2>
              <p className="mt-2 text-sm text-slate-600">Choose a strong password to secure your account.</p>
            </div>

            <form onSubmit={handleReset} noValidate className="space-y-4">
              <Field type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="New password (min. 6 chars)" autoComplete="new-password" disabled={loading} />
              <Field type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Confirm new password" autoComplete="new-password" disabled={loading} />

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

        {/* Step 4: Success */}
        {step === 4 && (
          <div className="text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle size={32} className="text-emerald-600" />
            </div>
            <h2 className="text-3xl font-black tracking-tight text-slate-900">Password reset!</h2>
            <p className="mt-2 text-sm text-slate-600">Your password has been updated. You can now sign in with your new password.</p>
            <Link to="/login" state={{ phone: `+251${phone.trim()}`, message: 'Password reset successful. Please sign in.' }} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl">
              Sign in now <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function Spinner() {
  return (
    <span style={{ display:'inline-block', width:18, height:18, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin 0.7s linear infinite', verticalAlign:'middle' }} />
  )
}
