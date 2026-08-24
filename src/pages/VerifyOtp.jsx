import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowRight, ArrowLeft, CheckCircle2, ShieldCheck,
  Smartphone, RefreshCw, KeyRound, Check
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

// ── +251 phone field ──────────────────────────────────────────────────────────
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px', background: '#F8FAFC', borderRight: '1.5px solid #D1D5DB', whiteSpace: 'nowrap', flexShrink: 0 }}>
          <span style={{ fontSize: 16, lineHeight: 1 }}>🇪🇹</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#374151' }}>+251</span>
        </div>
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

// ── 6-digit OTP input boxes ───────────────────────────────────────────────────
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

export default function VerifyOtp() {
  const { verifyOtp, sendOtp, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Extract pre-filled phone or dev OTP if navigated from login or register
  const passedPhone = location.state?.phone || ''
  const passedOtp = location.state?.otp || ''

  // Form states
  const [localPhone, setLocalPhone] = useState(
    passedPhone.startsWith('+251') ? passedPhone.slice(4) : passedPhone
  )
  const [hasPassedPhone] = useState(!!passedPhone)
  const [otp, setOtp] = useState(passedOtp)
  const [devOtp, setDevOtp] = useState(passedOtp)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)

  const [error, setError] = useState('')
  const [successInfo, setSuccessInfo] = useState(location.state?.message || '')
  const [verifiedSuccess, setVerifiedSuccess] = useState(false)

  const timerRef = useRef(null)

  useEffect(() => {
    if (resendCooldown > 0) {
      timerRef.current = setTimeout(() => setResendCooldown(c => c - 1), 1000)
    }
    return () => clearTimeout(timerRef.current)
  }, [resendCooldown])

  const getFullPhone = () => {
    if (hasPassedPhone && passedPhone.startsWith('+251')) return passedPhone
    return `+251${localPhone.trim()}`
  }

  // 1. Submit OTP Verification
  const handleVerify = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessInfo('')

    const fullPhone = getFullPhone()
    if (!localPhone.trim() && !hasPassedPhone) {
      setError('Please enter your phone number.')
      return
    }

    const cleanOtp = otp.replace(/\D/g, '')
    if (cleanOtp.length < 6) {
      setError('Please enter the complete 6-digit verification code.')
      return
    }

    setVerifying(true)
    try {
      const response = await verifyOtp(fullPhone, cleanOtp)
      setVerifiedSuccess(true)
      setSuccessInfo(response?.message || 'Phone number verified successfully.')

      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: {
            message: 'Phone number verified successfully. Please sign in to your account.',
            phone: fullPhone,
          }
        })
      }, 1500)
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please check the code and try again.')
    } finally {
      setVerifying(false)
    }
  }

  // 2. Resend OTP
  const handleResend = async () => {
    if (resendCooldown > 0 || resendLoading) return
    setError('')
    setSuccessInfo('')

    const fullPhone = getFullPhone()
    if (!localPhone.trim() && !hasPassedPhone) {
      setError('Please enter your phone number first to receive a code.')
      return
    }

    setResendLoading(true)
    try {
      const response = await sendOtp(fullPhone)
      console.log('[Auth] Send OTP response:', response)
      const returnedOtp = response?.otp || response?.code || response?.verification_code || response?.data?.otp || response?.data?.code
      if (returnedOtp) {
        setDevOtp(String(returnedOtp))
        setOtp(String(returnedOtp))
      }
      setSuccessInfo(response?.message || 'A new verification code has been sent.')
      setResendCooldown(60)
    } catch (err) {
      console.error('[Auth] Send OTP error:', err)
      setError(err.message || 'Failed to resend code. Please try again.')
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
              <ShieldCheck size={12} className="text-emerald-300" /> Secure verification
            </p>
            <h1 className="max-w-xs text-4xl font-black leading-tight tracking-tight">
              One quick step to activate your account.
            </h1>
          </div>

          <div className="relative z-10 space-y-3">
            {[
              ['Safe & Verified', 'Confirming your phone keeps your account and listings protected.'],
              ['Direct Communication', 'Sellers and buyers can easily reach you.'],
              ['Fast Login', 'Sign in smoothly as soon as verification is complete.'],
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

        {/* Right Side: Verification Form */}
        <div className="flex items-center justify-center p-6 sm:p-8 lg:p-10">
          <div className="w-full max-w-md">
            
            {/* Mobile Logo */}
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <Logo size={42} />
              <div>
                <p className="text-lg font-black text-ethio-primary">Ethio Delala</p>
                <p className="text-xs text-gray-500">Find your home</p>
              </div>
            </div>

            <div className="mb-6">
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
                <Smartphone size={12} /> Phone Verification
              </p>
              <h2 className="text-3xl font-black tracking-tight text-slate-900">Verify your phone</h2>
              <p className="mt-2 text-sm text-slate-600">
                Enter the 6-digit verification code sent to your phone number.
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

            <form onSubmit={handleVerify} noValidate className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Phone number
                </label>
                <PhoneField
                  value={localPhone}
                  onChange={setLocalPhone}
                  disabled={hasPassedPhone || verifying || verifiedSuccess}
                />
              </div>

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
                  onClick={handleResend}
                  disabled={resendLoading || verifying || verifiedSuccess}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#01579B] hover:text-[#013d6e] disabled:opacity-50"
                >
                  <RefreshCw size={13} className={resendLoading ? 'animate-spin' : ''} />
                  {resendLoading ? 'Sending new code…' : 'Resend verification code'}
                </button>
              )}
            </div>

            <div className="mt-4 text-center">
              <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700">
                <ArrowLeft size={13} /> Back to sign in
              </Link>
            </div>

          </div>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
