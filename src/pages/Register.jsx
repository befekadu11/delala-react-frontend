import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Eye, EyeOff, ArrowRight, ArrowLeft, CheckCircle2, ShieldCheck,
  UserRound, Smartphone, RefreshCw, KeyRound, Check
} from 'lucide-react'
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
function TextField({ type = 'text', value, onChange, placeholder, autoComplete, disabled }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        style={{ ...baseInput, padding: '12px 16px', background: disabled ? '#F9FAFB' : '#fff' }}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    </div>
  )
}

// ── +251 phone field ──────────────────────────────────────────────────────────
// Fixed +251 prefix badge; user enters only local digits (no leading 0), max 9 digits
function PhoneField({ value, onChange, disabled }) {
  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 9)
    onChange(digits)
  }

  return (
    <div style={{ marginBottom: 4 }}>
      <div
        style={{
          display: 'flex', alignItems: 'stretch',
          border: '1.5px solid #D1D5DB', borderRadius: 10,
          overflow: 'hidden', transition: 'border-color 0.15s, box-shadow 0.15s',
          background: disabled ? '#F9FAFB' : '#fff'
        }}
        onFocusCapture={e => { if (!disabled) { e.currentTarget.style.borderColor = '#01579B'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' } }}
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
          disabled={disabled}
          style={{ ...baseInput, border: 'none', borderRadius: 0, padding: '12px 14px', flex: 1, outline: 'none', boxShadow: 'none', background: 'transparent' }}
        />
      </div>
      <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4, marginBottom: 12, marginLeft: 2 }}>
        Enter without the leading 0 — e.g. 911 234 567
      </p>
    </div>
  )
}

// ── Password field ────────────────────────────────────────────────────────────
function PasswordField({ value, onChange, placeholder, autoComplete, disabled }) {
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
          disabled={disabled}
          style={{ ...baseInput, padding: '12px 44px 12px 16px', background: disabled ? '#F9FAFB' : '#fff' }}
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

// ── 6-digit OTP input ─────────────────────────────────────────────────────────
function OtpBoxes({ value, onChange, disabled }) {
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
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', margin: '16px 0 20px' }}>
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
            color: '#0F172A', background: d ? '#EFF6FF' : '#F8FAFC',
            border: `2px solid ${d ? '#01579B' : '#CBD5E1'}`,
            borderRadius: 12, outline: 'none',
            transition: 'all 0.15s ease',
          }}
          onFocus={e => {
            e.target.style.borderColor = '#01579B'
            e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.18)'
            e.target.select()
          }}
          onBlur={e => {
            e.target.style.borderColor = d ? '#01579B' : '#CBD5E1'
            e.target.style.boxShadow = 'none'
          }}
        />
      ))}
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
  const { register, verifyOtp, sendOtp, loading } = useAuth()
  const navigate = useNavigate()

  // Steps: 'form' | 'verify'
  const [step, setStep] = useState('form')

  // Registration form state
  const [name,  setName]  = useState('')
  const [phone, setPhone] = useState('')   // local digits only, no +251
  const [email, setEmail] = useState('')
  const [pw,    setPw]    = useState('')
  const [cpw,   setCpw]   = useState('')

  // Verification state
  const [registeredPhone, setRegisteredPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [devOtp, setDevOtp] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)

  // Status banners
  const [error, setError] = useState('')
  const [successInfo, setSuccessInfo] = useState('')
  const [verifiedSuccess, setVerifiedSuccess] = useState(false)

  const timerRef = useRef(null)

  // Countdown timer for Resend OTP
  useEffect(() => {
    if (resendCooldown > 0) {
      timerRef.current = setTimeout(() => setResendCooldown(c => c - 1), 1000)
    }
    return () => clearTimeout(timerRef.current)
  }, [resendCooldown])

  const startCooldown = (seconds = 60) => {
    setResendCooldown(seconds)
  }

  // 1. Submit Registration Form
  const handleSubmitRegister = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessInfo('')

    if (!name.trim())    { setError('Full name is required.'); return }
    if (!phone.trim())   { setError('Phone number is required.'); return }
    if (phone.length < 9){ setError('Enter your full 9-digit local number (e.g. 911 234 567).'); return }
    if (pw.length < 6)   { setError('Password must be at least 6 characters.'); return }
    if (pw !== cpw)      { setError("Passwords don't match."); return }

    const fullPhone = `+251${phone.trim()}`
    try {
      const response = await register(name.trim(), email.trim(), fullPhone, pw)
      console.log('[Auth] Register API response:', response)
      setRegisteredPhone(fullPhone)
      
      // Extract OTP if present in any common field name from backend
      const returnedOtp = response?.otp || response?.code || response?.verification_code || response?.data?.otp || response?.data?.code
      if (returnedOtp) {
        setDevOtp(String(returnedOtp))
        setOtp(String(returnedOtp))
      }
      
      setSuccessInfo(response?.message || 'Account created successfully. Please verify your phone number.')
      setStep('verify')
      startCooldown(60)
    } catch (err) {
      console.error('[Auth] Register error:', err)
      setError(err.message || 'Registration failed. Please try again.')
    }
  }

  // 2. Submit OTP Verification
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessInfo('')

    const cleanOtp = otp.replace(/\D/g, '')
    if (cleanOtp.length < 6) {
      setError('Please enter the complete 6-digit verification code.')
      return
    }

    setVerifying(true)
    try {
      const response = await verifyOtp(registeredPhone, cleanOtp)
      setVerifiedSuccess(true)
      setSuccessInfo(response?.message || 'Phone number verified successfully.')
      
      // Redirect to login page after short delay
      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: {
            message: 'Phone number verified successfully. Please log in to your account.',
            phone: registeredPhone,
          }
        })
      }, 1500)
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please check the code and try again.')
    } finally {
      setVerifying(false)
    }
  }

  // 3. Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendLoading) return
    setError('')
    setSuccessInfo('')
    setResendLoading(true)

    try {
      const response = await sendOtp(registeredPhone)
      console.log('[Auth] Send OTP response:', response)
      const returnedOtp = response?.otp || response?.code || response?.verification_code || response?.data?.otp || response?.data?.code
      if (returnedOtp) {
        setDevOtp(String(returnedOtp))
        setOtp(String(returnedOtp))
      }
      setSuccessInfo(response?.message || 'A new verification code has been sent.')
      startCooldown(60)
    } catch (err) {
      console.error('[Auth] Send OTP error:', err)
      setError(err.message || 'Failed to resend verification code. Please try again.')
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(41,182,246,0.18),_transparent_30%),linear-gradient(135deg,#eff9ff_0%,#f8fbff_45%,#eef5ff_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[28px] border border-sky-100 bg-white/80 shadow-[0_30px_80px_-30px_rgba(1,87,155,0.28)] backdrop-blur-sm lg:grid-cols-[1.02fr_0.98fr]">
        
        {/* Left Side: Brand Banner */}
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#013d6e] via-[#01579B] to-[#29B6F6] p-8 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.2),_transparent_28%)]" />
          <div className="relative z-10">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/10 backdrop-blur-sm">
                <Logo size={28} variant="white" />
              </div>
              <div>
                <p className="text-lg font-black tracking-tight">Ethio Delala</p>
                <p className="text-xs text-sky-100/80">Find your home</p>
              </div>
            </div>

            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-100">
              <ShieldCheck size={12} className="text-emerald-300" /> Trusted by buyers & renters
            </p>
            <h1 className="max-w-xs text-4xl font-black leading-tight tracking-tight">
              {step === 'verify' ? 'Secure verification in one step.' : 'Create an account and move faster.'}
            </h1>
          </div>

          <div className="relative z-10 space-y-3">
            {[
              ['Save homes you love', 'Keep a shortlist of homes you want to revisit.'],
              ['List with confidence', 'Upload your property with guided validation and support.'],
              ['Stay connected', 'Chat and coordinate with sellers in one place.'],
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

        {/* Right Side: Form or OTP Verification */}
        <div className="flex items-center justify-center p-6 sm:p-8 lg:p-10">
          <div className="w-full max-w-md">
            
            {/* Mobile Header */}
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <Logo size={42} />
              <div>
                <p className="text-lg font-black text-ethio-primary">Ethio Delala</p>
                <p className="text-xs text-gray-500">Find your home</p>
              </div>
            </div>

            {/* Step 1: Registration Form */}
            {step === 'form' && (
              <>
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

                <form onSubmit={handleSubmitRegister} noValidate className="space-y-4">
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

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
                  >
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
              </>
            )}

            {/* Step 2: OTP Verification Screen */}
            {step === 'verify' && (
              <>
                <div className="mb-6">
                  <div className="mb-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => { setStep('form'); setError(''); setSuccessInfo('') }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 transition-colors"
                    >
                      <ArrowLeft size={14} /> Back to details
                    </button>
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-[#01579B]">
                      Step 2 of 2
                    </span>
                  </div>

                  <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
                    <Smartphone size={12} /> Verify Phone
                  </p>
                  <h2 className="text-3xl font-black tracking-tight text-slate-900">Verify your phone</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    We sent a 6-digit code to <strong className="font-semibold text-slate-900">{registeredPhone}</strong>. Enter it below to activate your account.
                  </p>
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

                {/* Error Banner */}
                {error && (
                  <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {/* Success Notice */}
                {successInfo && !error && (
                  <div className={`mb-4 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${verifiedSuccess ? 'border-emerald-200 bg-emerald-50 text-emerald-800 font-medium' : 'border-blue-200 bg-blue-50 text-blue-800'}`}>
                    <CheckCircle2 size={16} className={`mt-0.5 flex-shrink-0 ${verifiedSuccess ? 'text-emerald-600' : 'text-blue-600'}`} />
                    <span>{successInfo}</span>
                  </div>
                )}

                {/* Verification Form */}
                <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
                  <div>
                    <label className="block text-center text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Enter 6-Digit Code
                    </label>
                    <OtpBoxes value={otp} onChange={setOtp} disabled={verifying || verifiedSuccess} />
                  </div>

                  <button
                    type="submit"
                    disabled={verifying || loading || otp.replace(/\D/g, '').length < 6 || verifiedSuccess}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#01579B] to-[#0d8bd9] px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-sky-500/20 transition hover:translate-y-[-1px] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {verifying ? (
                      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    ) : verifiedSuccess ? (
                      <>
                        <Check size={18} />
                        Verified! Redirecting to login…
                      </>
                    ) : (
                      <>
                        Verify Phone Number
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </form>

                {/* Resend Section */}
                <div className="mt-6 border-t border-slate-100 pt-5 text-center">
                  {resendCooldown > 0 ? (
                    <p className="text-xs text-slate-500">
                      Didn’t receive the code? Resend in{' '}
                      <span className="font-bold text-slate-700">{resendCooldown}s</span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendLoading || verifying || verifiedSuccess}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#01579B] hover:text-[#013d6e] disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={resendLoading ? 'animate-spin' : ''} />
                      {resendLoading ? 'Sending new code…' : 'Resend verification code'}
                    </button>
                  )}
                </div>

                <div className="mt-4 text-center">
                  <Link to="/login" className="text-xs font-semibold text-slate-500 hover:text-slate-700">
                    Already verified? <span className="text-[#01579B]">Go to sign in</span>
                  </Link>
                </div>
              </>
            )}

          </div>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
