/**
 * PaymentPage.jsx
 *
 * Flow:
 *  1. User selects listing details (type, price) and a visibility plan.
 *  2. For paid plans, user transfers money and uploads a screenshot.
 *  3. createListing() is called — listing is created with backend-default status ('draft').
 *  4. For paid plans, createPayment() records the transfer proof.
 *  5. Listing remains 'draft'. The backend workflow (admin review) controls
 *     when it becomes publicly visible. The frontend never sets status.
 *
 * Rule 6: The backend enforces that only verified properties can be listed.
 * Rule 1/5: owner is derived server-side; we never send owner in the listing body.
 */
import { useState, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Zap, Star, CheckCircle, Copy, Check, Upload, X, CreditCard, Home, Flame, Smartphone, Landmark, ReceiptText, ShieldCheck } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import { createListing, createPayment } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { propertyLabel as listingTitle } from '../utils/propertyLabel.js'

// ── Plans ────────────────────────────────────────────────────────────────────
const PLANS = [
  {
    id: 'free', label: 'Free', rate: 0, icon: <CheckCircle size={22} />,
    color: '#6B7280', bg: '#F9FAFB', border: '#D1D5DB',
    desc: 'List at no cost. Standard visibility.',
  },
  {
    id: 'boost', label: 'Boost', rate: 0.03, icon: <Zap size={22} />,
    color: '#01579B', bg: '#E3F2FD', border: '#29B6F6',
    desc: '3% of listing price. Featured placement + highlighted badge.',
  },
  {
    id: 'premium', label: 'Premium Boost', rate: 0.05, icon: <Star size={22} />,
    color: '#7C3AED', bg: '#F5F3FF', border: '#A78BFA',
    desc: '5% of listing price. Homepage spotlight + priority ranking.',
  },
]

// ── Payment methods with transfer details ────────────────────────────────────
const METHODS = [
  {
    id:              'telebirr',
    label:           'Tele Birr',
    detail:          'Send to phone number',
    value:           '0911 223 344',
    rawValue:        '0911223344',
    // Values sent to backend Payment model fields
    payment_provider:'Telebirr',
    payment_method:  'Mobile Money',
    icon:            <Smartphone size={18} />,
  },
  {
    id:              'cbebirr',
    label:           'CBE Birr',
    detail:          'Send to account number',
    value:           '1000 1234 5678 12',
    rawValue:        '10001234567812',
    payment_provider:'CBE',
    payment_method:  'Bank Transfer',
    icon:            <Landmark size={18} />,
  },
]

// ── Shared input style ────────────────────────────────────────────────────────
const inp = {
  display: 'block', width: '100%', padding: '10px 14px', fontSize: 14,
  color: '#111827', background: '#F9FAFB', border: '1.5px solid #D1D5DB',
  borderRadius: 10, outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s, box-shadow 0.15s',
}
const onF = e => { e.target.style.borderColor = '#01579B'; e.target.style.boxShadow = '0 0 0 3px rgba(1,87,155,0.15)' }
const onB = e => { e.target.style.borderColor = '#D1D5DB'; e.target.style.boxShadow = 'none' }

// ─────────────────────────────────────────────────────────────────────────────
export default function PaymentPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const selectedProps = location.state?.selectedProps || []

  const [plan,           setPlan]           = useState('free')
  const [method,         setMethod]         = useState('telebirr')
  const [loading,        setLoading]        = useState(false)
  const [error,          setError]          = useState('')
  const [copied,         setCopied]         = useState(false)
  // Screenshot proof — sent directly to backend as a file (ImageField)
  const [screenshot,     setScreenshot]     = useState(null)   // File
  const [screenshotPrev, setScreenshotPrev] = useState(null)   // blob URL for preview
  const screenshotRef = useRef(null)

  // Per-property listing details
  const [listingData, setListingData] = useState(
    () => Object.fromEntries(selectedProps.map(p => [p.id, { price: '', listing_type: 'sale' }]))
  )

  const setField = (propId, field, val) =>
    setListingData(prev => ({ ...prev, [propId]: { ...prev[propId], [field]: val } }))

  const selectedPlan   = PLANS.find(p  => p.id  === plan)
  const selectedMethod = METHODS.find(m => m.id  === method)
  const isPaid         = plan !== 'free'

  const feeRows = selectedProps.map(p => {
    const ld    = listingData[p.id] || {}
    const price = Number(String(ld.price || '').replace(/\D/g, '')) || 0
    return { ...p, price, fee: Math.round(price * selectedPlan.rate) }
  })
  const total = feeRows.reduce((s, r) => s + r.fee, 0)

  // ── Copy transfer target to clipboard ──────────────────────────────────────
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedMethod.rawValue)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable — ignore */ }
  }

  // ── Screenshot file pick ───────────────────────────────────────────────────
  const handleScreenshot = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Screenshot must be an image file (JPG, PNG, etc.).')
      return
    }
    setError('')
    setScreenshot(file)
    setScreenshotPrev(URL.createObjectURL(file))
    e.target.value = ''   // allow re-selecting the same file
  }

  const removeScreenshot = () => {
    setScreenshot(null)
    setScreenshotPrev(null)
  }

  // ── Publish ────────────────────────────────────────────────────────────────
  const handlePublish = async () => {
    for (const p of selectedProps) {
      const ld = listingData[p.id] || {}
      if (!ld.price || !String(ld.price).replace(/\D/g, '')) {
        setError(`Enter a price for "${listingTitle(p)}".`); return
      }
    }
    if (isPaid && !method)     { setError('Choose a payment method.'); return }
    if (isPaid && !screenshot) { setError('Upload a screenshot of your payment to continue.'); return }

    setLoading(true)
    setError('')

    try {
      // Step 1: Create all listings (status defaults to 'draft' on backend)
      const createdListings = await Promise.all(
        selectedProps.map(p => {
          const ld    = listingData[p.id] || {}
          const price = Number(String(ld.price || '').replace(/\D/g, ''))
          return createListing({
            property:     p.id,
            title:        listingTitle(p),
            listing_type: ld.listing_type || 'sale',
            price:        String(price),
            currency:     'ETB',
            price_period: ld.listing_type === 'rent' ? 'monthly' : 'total',
          })
        })
      )

      if (isPaid) {
        // Step 2: POST a Payment record for each listing with the screenshot file.
        // screenshot is an ImageField on the backend — must be multipart/form-data.
        await Promise.all(
          createdListings.map((listing, i) => {
            const ld  = listingData[selectedProps[i].id] || {}
            const price = Number(String(ld.price || '').replace(/\D/g, ''))
            const fee   = Math.round(price * selectedPlan.rate)

            const fd = new FormData()
            fd.append('listing',          listing.id)
            fd.append('amount',           String(fee))
            fd.append('payment_provider', selectedMethod.payment_provider)
            fd.append('payment_method',   selectedMethod.payment_method)
            fd.append('screenshot',       screenshot, screenshot.name)
            return createPayment(fd)
          })
        )
        // Listing stays 'draft'. The backend workflow publishes it after
        // admin verifies the payment screenshot.
      }
      // Free plan: listing stays 'draft'. The backend sets the default status
      // on creation and controls when it becomes publicly visible.

      navigate('/profile', { state: { submittedListing: true } })
    } catch (err) {
      setError(parseDRFError(err) || err?.message || 'Failed to create listing.')
    } finally {
      setLoading(false)
    }
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (selectedProps.length === 0) {
    return (
      <div className="page-shell min-h-screen bg-white">
        <Navbar />
        <div className="max-w-xl mx-auto px-4 py-20 text-center text-ethio-muted">
          <p className="text-base font-semibold mb-4">No properties selected.</p>
          <button onClick={() => navigate('/list-property')}
            className="px-5 py-2 bg-ethio-primary text-white text-sm font-semibold rounded-full">
            ← Back to listing
          </button>
        </div>
      </div>
    )
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f3faff_0%,#ffffff_220px)]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* Header */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-sky-700">
              <CreditCard size={13} /> Listing checkout
            </p>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Choose a visibility plan</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">Set your listing details, then choose the level of attention your property deserves.</p>
          </div>
          <button onClick={() => navigate('/profile')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-sky-200 hover:text-sky-700 transition whitespace-nowrap">
            Exit
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* ── Listing details (price + type per property) ── */}
        <div className="mb-7">
          <p className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-ethio-ink"><Home size={16} className="text-ethio-primary" /> Listing details</p>
          <div className="space-y-4">
            {selectedProps.map(p => {
              const ld = listingData[p.id] || {}
              return (
                <div key={p.id} className="p-4 border border-ethio-border rounded-2xl bg-white/90 shadow-soft">
                  <p className="text-sm font-bold text-ethio-ink mb-3 truncate">{listingTitle(p)}</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                        Listing type <span style={{ color: '#EF4444' }}>*</span>
                      </label>
                      <select value={ld.listing_type || 'sale'}
                        onChange={e => setField(p.id, 'listing_type', e.target.value)}
                        style={inp} onFocus={onF} onBlur={onB}>
                        <option value="sale">For sale</option>
                        <option value="rent">For rent</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                        Price (ETB{ld.listing_type === 'rent' ? '/mo' : ''}) <span style={{ color: '#EF4444' }}>*</span>
                      </label>
                      <input
                        type="text" inputMode="numeric"
                        value={ld.price ? Number(String(ld.price).replace(/\D/g, '')).toLocaleString() : ''}
                        onChange={e => setField(p.id, 'price', e.target.value.replace(/\D/g, ''))}
                        placeholder="e.g. 2 500 000"
                        style={inp} onFocus={onF} onBlur={onB}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Visibility plan ── */}
        <p className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-ethio-ink"><Flame size={16} className="text-orange-500" /> Visibility plan</p>
        <div className="space-y-3 mb-6">
          {PLANS.map(p => {
            const active = plan === p.id
            return (
              <button key={p.id} type="button" onClick={() => setPlan(p.id)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 16,
                  padding: '14px 18px', borderRadius: 14, cursor: 'pointer',
                  textAlign: 'left', transition: 'all 0.15s',
                  border: `2px solid ${active ? p.border : '#E5E7EB'}`,
                  background: active ? p.bg : '#fff',
                }}>
                <span style={{ color: active ? p.color : '#9CA3AF', flexShrink: 0 }}>{p.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: active ? p.color : '#111827' }}>{p.label}</div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{p.desc}</div>
                </div>
                {active && (
                  <span style={{ width: 20, height: 20, borderRadius: '50%', background: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* ── Fee breakdown ── */}
        {isPaid && (
          <div className="border border-ethio-border rounded-2xl overflow-hidden mb-6 bg-white/90 shadow-soft">
            <div className="flex items-center gap-2 px-5 py-3 border-b border-ethio-border bg-slate-50/80 text-xs font-bold uppercase tracking-[0.1em] text-ethio-muted">
              <ReceiptText size={14} className="text-ethio-primary" /> Fee summary
            </div>
            <div className="divide-y divide-ethio-border">
              {feeRows.map((r, i) => (
                <div key={r.id || i} className="flex items-center justify-between px-5 py-3 text-sm">
                  <span className="text-ethio-muted truncate max-w-[200px]">{listingTitle(r) || `Property ${i + 1}`}</span>
                  <span className="font-semibold text-ethio-ink shrink-0 ml-4">ETB {r.fee.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between px-5 py-4 border-t border-ethio-border bg-ethio-tint">
              <span className="font-bold text-ethio-primary">Total</span>
              <span className="font-bold text-ethio-primary text-lg">ETB {total.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* ── Payment method selector ── */}
        {isPaid && (
          <div className="mb-4">
            <p className="text-sm font-semibold text-ethio-ink mb-3">Payment method</p>
            <div className="space-y-3">
              {METHODS.map(m => (
                <label key={m.id}
                  className={`flex items-center gap-3 px-5 py-3.5 border-2 rounded-xl cursor-pointer transition ${
                    method === m.id
                      ? 'border-ethio-primary bg-ethio-tint'
                      : 'border-ethio-border bg-white hover:border-ethio-primary/40'
                  }`}>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                    method === m.id ? 'border-ethio-primary' : 'border-ethio-border'
                  }`}>
                    {method === m.id && <div className="w-2.5 h-2.5 rounded-full bg-ethio-primary" />}
                  </div>
                  <input
                    type="radio" name="method" value={m.id}
                    checked={method === m.id} onChange={() => setMethod(m.id)}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 text-sm font-medium text-ethio-ink">{m.icon} {m.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* ── Transfer instructions — shown after method is chosen ── */}
        {isPaid && selectedMethod && (
          <div className="mb-6 p-5 rounded-2xl border border-ethio-primary/30 bg-gradient-to-br from-ethio-tint to-white shadow-soft">
            <p className="text-xs font-semibold text-ethio-muted mb-1 uppercase tracking-wide">
              <span className="inline-flex items-center gap-2"><ShieldCheck size={14} className="text-ethio-primary" /> {selectedMethod.detail}</span>
            </p>
            <div className="flex items-center justify-between gap-3">
              <span className="text-2xl font-black text-ethio-ink tracking-widest select-all">
                {selectedMethod.value}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ethio-primary/30 bg-white text-ethio-primary text-xs font-semibold hover:bg-ethio-tint transition shrink-0"
              >
                {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
              </button>
            </div>
            <p className="text-xs text-ethio-muted mt-2">
              Send exactly <strong>ETB {total.toLocaleString()}</strong> to the{' '}
              {selectedMethod.id === 'telebirr' ? 'phone number' : 'account number'} above,
              then upload a screenshot of the confirmation below to submit your payment proof.
            </p>
          </div>
        )}

        {/* ── Screenshot upload ── */}
        {isPaid && (
          <div className="mb-6">
            <p className="text-sm font-semibold text-ethio-ink mb-1">
              Payment screenshot <span className="text-red-500">*</span>
            </p>
            <p className="text-xs text-ethio-muted mb-3">
              Take a screenshot of your transfer confirmation and upload it here as proof of payment.
            </p>

            {/* Hidden input */}
            <input
              ref={screenshotRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleScreenshot}
            />

            {screenshotPrev ? (
              /* Preview */
              <div className="rounded-2xl overflow-hidden border-2 border-ethio-primary/40 bg-ethio-tint/30">
                <img
                  src={screenshotPrev}
                  alt="Payment screenshot preview"
                  className="w-full max-h-72 object-contain"
                />
                <div className="px-4 py-2.5 bg-green-50 border-t border-green-200 flex items-center gap-2">
                  <CheckCircle size={14} className="text-green-600 shrink-0" />
                  <span className="text-xs text-green-700 font-medium truncate flex-1">{screenshot?.name}</span>
                  <button
                    type="button"
                    onClick={() => screenshotRef.current?.click()}
                    className="text-xs text-ethio-primary underline shrink-0"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={removeScreenshot}
                    className="w-5 h-5 rounded-full bg-red-100 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition shrink-0"
                    aria-label="Remove screenshot"
                  >
                    <X size={11} />
                  </button>
                </div>
              </div>
            ) : (
              /* Drop-zone / upload button */
              <button
                type="button"
                onClick={() => screenshotRef.current?.click()}
                className="w-full flex flex-col items-center gap-3 px-4 py-8 rounded-2xl border-2 border-dashed border-ethio-border hover:border-ethio-primary hover:bg-ethio-tint/30 transition cursor-pointer bg-white"
              >
                <div className="w-12 h-12 rounded-full bg-ethio-tint flex items-center justify-center">
                  <Upload size={22} className="text-ethio-primary" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-ethio-ink">Click to upload screenshot</p>
                  <p className="text-xs text-ethio-muted mt-0.5">JPG, PNG or WebP — max 10 MB</p>
                </div>
              </button>
            )}
          </div>
        )}

        {/* ── Publish button ── */}
        <button
          onClick={handlePublish}
          disabled={loading || (isPaid && !screenshot)}
          className="w-full py-3.5 bg-ethio-primary text-white font-bold rounded-xl hover:bg-ethio-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-card"
        >
        {loading
            ? (
              <span className="inline-flex items-center justify-center gap-2">
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Publishing…
              </span>
            )
            : isPaid
              ? `Submit & Pay ETB ${total.toLocaleString()}`
              : '✓ Submit listing'}
        </button>

        {isPaid && !screenshot && (
          <p className="text-center text-xs text-red-400 mt-2">
            Upload your payment screenshot to enable the publish button.
          </p>
        )}
        {!isPaid && (
          <p className="text-center text-xs text-ethio-muted mt-3">
            Your listing will be submitted for review. It becomes publicly visible once approved.
          </p>
        )}

      </main>
    </div>
  )
}
