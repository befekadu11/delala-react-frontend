/**
 * PaymentPage.jsx — premium iOS-like redesign
 * All business logic, API calls, and validation rules preserved exactly.
 */
import { useState, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Zap, Star, CheckCircle2, Copy, Check, Upload, X,
  CreditCard, Home, Flame, Smartphone, Landmark,
  ReceiptText, ShieldCheck, ArrowLeft, BadgeCheck,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import { createListing, updateListing, createPayment } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { propertyLabel as listingTitle } from '../utils/propertyLabel.js'
import { saveListingPlan } from '../utils/planHelper.js'
import { useAuth } from '../context/AuthContext.jsx'

const PLANS = [
  {
    id: 'free',    label: 'Free',          rate: 0,    icon: BadgeCheck,
    color: '#546E7A', activeBg: '#F5FAFF',  activeBorder: '#D6E8F7',
    desc: 'List at no cost. Standard visibility in search results.',
  },
  {
    id: 'boost',   label: 'Boost',         rate: 0.03, icon: Zap,
    color: '#01579B', activeBg: '#E3F2FD',  activeBorder: '#29B6F6',
    desc: '3% fee · Featured placement + highlighted badge.',
  },
  {
    id: 'premium', label: 'Premium Boost', rate: 0.05, icon: Star,
    color: '#7C3AED', activeBg: '#F5F3FF',  activeBorder: '#A78BFA',
    desc: '5% fee · Homepage spotlight + priority ranking.',
  },
]

const METHODS = [
  {
    id: 'telebirr', label: 'Tele Birr',  detail: 'Send to phone number',
    value: '0911 223 344', rawValue: '0911223344',
    payment_provider: 'Telebirr', payment_method: 'Mobile Money', icon: Smartphone,
  },
  {
    id: 'cbebirr',  label: 'CBE Birr',   detail: 'Send to account number',
    value: '1000 1234 5678 12', rawValue: '10001234567812',
    payment_provider: 'CBE', payment_method: 'Bank Transfer', icon: Landmark,
  },
]

/* ── Shared field style helpers ── */
const fieldStyle = {
  display:'block', width:'100%', padding:'11px 14px', fontSize:14,
  color:'#0D1B2A', background:'#ffffff', border:'1.5px solid #D6E8F7',
  borderRadius:12, outline:'none', boxSizing:'border-box',
  transition:'border-color 0.15s, box-shadow 0.15s', fontFamily:'inherit',
}
const onFocus = e => { e.target.style.borderColor='#29B6F6'; e.target.style.boxShadow='0 0 0 3px rgba(41,182,246,0.15)' }
const onBlur  = e => { e.target.style.borderColor='#D6E8F7'; e.target.style.boxShadow='none' }

export default function PaymentPage() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { user }  = useAuth()
  const selectedProps = location.state?.selectedProps || []
  const isUpgrade     = !!location.state?.isUpgrade || !!location.state?.existingListingId
  const existingListingId = location.state?.existingListingId || null
  const defaultPlan   = location.state?.defaultPlan || (isUpgrade ? 'boost' : 'free')

  const [plan,           setPlan]           = useState(defaultPlan)
  const [method,         setMethod]         = useState('telebirr')
  const [loading,        setLoading]        = useState(false)
  const [error,          setError]          = useState('')
  const [copied,         setCopied]         = useState(false)
  const [screenshot,     setScreenshot]     = useState(null)
  const [screenshotPrev, setScreenshotPrev] = useState(null)
  const screenshotRef = useRef(null)

  const [listingData, setListingData] = useState(
    () => Object.fromEntries(selectedProps.map(p => [
      p.id,
      {
        price: p.price ? String(p.price) : '',
        listing_type: p.listing_type || 'sale',
      }
    ]))
  )
  const setField = (propId, field, val) =>
    setListingData(prev => ({ ...prev, [propId]: { ...prev[propId], [field]: val } }))

  const selectedPlan   = PLANS.find(p => p.id === plan)
  const selectedMethod = METHODS.find(m => m.id === method)
  const isPaid = plan !== 'free'

  const feeRows = selectedProps.map(p => {
    const ld    = listingData[p.id] || {}
    const price = Number(String(ld.price||'').replace(/\D/g,'')) || 0
    return { ...p, price, fee: Math.round(price * selectedPlan.rate) }
  })
  const total = feeRows.reduce((s,r) => s + r.fee, 0)

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(selectedMethod.rawValue); setCopied(true); setTimeout(()=>setCopied(false),2000) } catch {}
  }

  const handleScreenshot = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Screenshot must be an image file (JPG, PNG, etc.).'); return }
    setError(''); setScreenshot(file); setScreenshotPrev(URL.createObjectURL(file))
    e.target.value = ''
  }

  const removeScreenshot = () => { setScreenshot(null); setScreenshotPrev(null) }

  const handlePublish = async () => {
    for (const p of selectedProps) {
      const ld = listingData[p.id] || {}
      if (!ld.price || !String(ld.price).replace(/\D/g,'')) {
        setError(`Enter a price for "${listingTitle(p)}".`); return
      }
    }
    if (isPaid && !method)     { setError('Choose a payment method.'); return }
    if (isPaid && !screenshot) { setError('Upload a screenshot of your payment to continue.'); return }
    setLoading(true); setError('')
    try {
      const initialStatus = isPaid ? 'draft' : 'published'
      let createdListings = []

      if (isUpgrade && existingListingId) {
        const p = selectedProps[0] || {}
        const ld = listingData[p.id] || {}
        const price = Number(String(ld.price||'').replace(/\D/g,''))
        const updated = await updateListing(existingListingId, {
          title:        listingTitle(p),
          listing_type: ld.listing_type || 'sale',
          price:        String(price),
          currency:     'ETB',
          price_period: ld.listing_type === 'rent' ? 'monthly' : 'total',
          status:       initialStatus,
        })
        createdListings = [updated]
        saveListingPlan(existingListingId, plan)
        if (p.id) saveListingPlan(`prop_${p.id}`, plan)
      } else {
        createdListings = await Promise.all(
          selectedProps.map(p => {
            const ld    = listingData[p.id] || {}
            const price = Number(String(ld.price||'').replace(/\D/g,''))
            return createListing({
              property:     p.id,
              title:        listingTitle(p),
              listing_type: ld.listing_type || 'sale',
              price:        String(price),
              currency:     'ETB',
              price_period: ld.listing_type === 'rent' ? 'monthly' : 'total',
              status:       initialStatus,
            })
          })
        )

        // Save plan registry in frontend local storage
        createdListings.forEach((listing, i) => {
          saveListingPlan(listing.id, plan)
          if (selectedProps[i]?.id) {
            saveListingPlan(`prop_${selectedProps[i].id}`, plan)
          }
        })
      }

      if (isPaid) {
        await Promise.all(
          createdListings.map((listing, i) => {
            const propId = selectedProps[i]?.id || selectedProps[0]?.id
            const ld    = listingData[propId] || {}
            const price = Number(String(ld.price||'').replace(/\D/g,''))
            const fee   = Math.round(price * selectedPlan.rate)
            const fd    = new FormData()
            fd.append('listing',          listing.id)
            fd.append('amount',           String(fee))
            fd.append('user',             String(user.id))
            fd.append('payment_provider', selectedMethod.payment_provider)
            fd.append('payment_method',   selectedMethod.payment_method)
            fd.append('screenshot',       screenshot, screenshot.name)
            return createPayment(fd)
          })
        )
      }
      navigate('/profile', { state: { submittedListing: true, plan, isUpgrade } })
    } catch (err) {
      setError(parseDRFError(err) || err?.message || (isUpgrade ? 'Failed to upgrade listing.' : 'Failed to create listing.'))
    } finally {
      setLoading(false)
    }
  }

  /* ── Empty state ── */
  if (selectedProps.length === 0) {
    return (
      <div className="min-h-screen" style={{ background:'#F5FAFF' }}>
        <Navbar />
        <div className="flex flex-col items-center justify-center py-28 gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background:'#E3F2FD' }}>
            <CreditCard size={28} style={{ color:'#01579B' }} />
          </div>
          <p className="text-base font-bold text-ethio-ink">No properties selected.</p>
          <button onClick={() => navigate('/list-property')}
            className="inline-flex items-center gap-2 rounded-full text-sm font-semibold text-white transition-all hover:-translate-y-px"
            style={{ padding:'10px 20px', background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)' }}>
            <ArrowLeft size={14} /> Back to listing
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen" style={{ background:'linear-gradient(180deg, #F0F8FF 0%, #ffffff 240px)' }}>
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-8 sm:px-6 lg:py-10">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <div className="section-chip mb-3">
              {isUpgrade ? <Zap size={11} /> : <CreditCard size={11} />} {isUpgrade ? 'UPGRADE LISTING PLAN' : 'LISTING CHECKOUT'}
            </div>
            <h1 className="text-2xl font-black tracking-tight text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
              {isUpgrade ? 'Boost & Upgrade your listing' : 'Choose a visibility plan'}
            </h1>
            <p className="text-sm text-ethio-muted mt-1">
              {isUpgrade
                ? 'Upgrade your visibility plan to Boost or Premium Boost to get featured and reach 10x more buyers.'
                : 'Set your listing details, then pick the right level of attention.'}
            </p>
          </div>
          <button onClick={() => navigate('/profile')}
            className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold transition-all shrink-0 cursor-pointer"
            style={{ padding:'8px 16px', background:'#ffffff', border:'1.5px solid #D6E8F7', color:'#546E7A', boxShadow:'0 1px 4px rgba(1,87,155,0.07)' }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(1,87,155,0.3)';e.currentTarget.style.color='#01579B'}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor='#D6E8F7';e.currentTarget.style.color='#546E7A'}}>
            Exit
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center gap-3 p-4 rounded-card-xl text-sm"
            style={{ background:'#FEF2F2', border:'1px solid #FCA5A5', color:'#DC2626' }}>
            <X size={14} style={{ flexShrink:0 }} /> {error}
          </div>
        )}

        {/* ── Listing details ── */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm font-bold text-ethio-ink mb-3">
            <Home size={15} style={{ color:'#01579B' }} /> Listing details
          </div>
          <div className="space-y-3">
            {selectedProps.map(p => {
              const ld = listingData[p.id] || {}
              return (
                <div key={p.id} className="rounded-card-xl border border-ethio-border p-4"
                  style={{ background:'#ffffff', boxShadow:'0 2px 8px rgba(1,87,155,0.05)' }}>
                  <p className="text-sm font-bold text-ethio-ink mb-3 truncate">{listingTitle(p)}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label style={{ display:'block', fontSize:12, fontWeight:600, color:'#546E7A', marginBottom:5 }}>
                        Listing type <span style={{ color:'#EF4444' }}>*</span>
                      </label>
                      <select value={ld.listing_type||'sale'}
                        onChange={e=>setField(p.id,'listing_type',e.target.value)}
                        style={fieldStyle} onFocus={onFocus} onBlur={onBlur}>
                        <option value="sale">For Sale</option>
                        <option value="rent">For Rent</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display:'block', fontSize:12, fontWeight:600, color:'#546E7A', marginBottom:5 }}>
                        Price (ETB{ld.listing_type==='rent'?'/mo':''}) <span style={{ color:'#EF4444' }}>*</span>
                      </label>
                      <input type="text" inputMode="numeric"
                        value={ld.price ? Number(String(ld.price).replace(/\D/g,'')).toLocaleString() : ''}
                        onChange={e=>setField(p.id,'price',e.target.value.replace(/\D/g,''))}
                        placeholder="e.g. 2,500,000"
                        style={fieldStyle} onFocus={onFocus} onBlur={onBlur} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Visibility plan ── */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm font-bold text-ethio-ink mb-3">
            <Flame size={15} style={{ color:'#E07A3E' }} /> Visibility plan
          </div>
          <div className="space-y-2">
            {PLANS.map(p => {
              const active   = plan === p.id
              const PlanIcon = p.icon
              return (
                <button key={p.id} type="button" onClick={() => setPlan(p.id)}
                  className="w-full flex items-center gap-4 text-left transition-all duration-200"
                  style={{
                    padding:'14px 16px', borderRadius:16, cursor:'pointer',
                    background: active ? p.activeBg : '#ffffff',
                    border: `1.5px solid ${active ? p.activeBorder : '#D6E8F7'}`,
                    boxShadow: active ? `0 4px 16px -6px ${p.color}33` : '0 1px 4px rgba(1,87,155,0.05)',
                  }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: active ? p.color : '#F5FAFF', boxShadow: active ? `0 4px 12px -4px ${p.color}55` : 'none', transition:'all 0.2s' }}>
                    <PlanIcon size={18} style={{ color: active ? '#ffffff' : '#78909C' }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold" style={{ color: active ? p.color : '#0D1B2A' }}>{p.label}</div>
                    <div className="text-xs text-ethio-muted mt-0.5">{p.desc}</div>
                  </div>
                  {/* Radio indicator */}
                  <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all"
                    style={{ borderColor: active ? p.color : '#D6E8F7', background: active ? p.color : 'transparent' }}>
                    {active && <div style={{ width:8, height:8, borderRadius:'50%', background:'#fff' }} />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── Fee breakdown ── */}
        {isPaid && (
          <div className="mb-6 rounded-card-xl border border-ethio-border overflow-hidden"
            style={{ background:'#ffffff', boxShadow:'0 2px 8px rgba(1,87,155,0.05)' }}>
            <div className="flex items-center gap-2 px-4 py-3 border-b border-ethio-border text-xs font-bold uppercase tracking-widest text-ethio-muted"
              style={{ background:'#F5FAFF' }}>
              <ReceiptText size={13} style={{ color:'#01579B' }} /> Fee summary
            </div>
            <div className="divide-y divide-ethio-border">
              {feeRows.map((r, i) => (
                <div key={r.id||i} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="text-ethio-muted truncate max-w-[200px]">{listingTitle(r)||`Property ${i+1}`}</span>
                  <span className="font-bold text-ethio-ink shrink-0 ml-4">ETB {r.fee.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between px-4 py-3.5 border-t border-ethio-border"
              style={{ background:'linear-gradient(135deg, #E3F2FD 0%, #F5FAFF 100%)' }}>
              <span className="text-sm font-bold text-ethio-primary">Total due</span>
              <span className="text-xl font-black text-ethio-primary">ETB {total.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* ── Payment method ── */}
        {isPaid && (
          <div className="mb-5">
            <p className="text-sm font-bold text-ethio-ink mb-3">Payment method</p>
            <div className="space-y-2">
              {METHODS.map(m => {
                const MIcon = m.icon
                return (
                  <label key={m.id}
                    className="flex items-center gap-3 cursor-pointer transition-all duration-200"
                    style={{
                      padding:'13px 16px', borderRadius:14,
                      background: method===m.id ? '#E3F2FD' : '#ffffff',
                      border: `1.5px solid ${method===m.id ? '#29B6F6' : '#D6E8F7'}`,
                      boxShadow: method===m.id ? '0 4px 14px -6px rgba(41,182,246,0.3)' : '0 1px 4px rgba(1,87,155,0.05)',
                    }}>
                    <input type="radio" name="method" value={m.id}
                      checked={method===m.id} onChange={()=>setMethod(m.id)} className="sr-only" />
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: method===m.id ? '#01579B' : '#F5FAFF' }}>
                      <MIcon size={15} style={{ color: method===m.id ? '#fff' : '#78909C' }} />
                    </div>
                    <span className="text-sm font-semibold text-ethio-ink flex-1">{m.label}</span>
                    <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                      style={{ borderColor: method===m.id ? '#01579B' : '#D6E8F7', background: method===m.id ? '#01579B' : 'transparent' }}>
                      {method===m.id && <div style={{ width:8, height:8, borderRadius:'50%', background:'#fff' }} />}
                    </div>
                  </label>
                )
              })}
            </div>
          </div>
        )}

        {/* ── Transfer instructions ── */}
        {isPaid && selectedMethod && (
          <div className="mb-6 rounded-card-xl border p-5"
            style={{ background:'linear-gradient(135deg, #E3F2FD 0%, #ffffff 100%)', borderColor:'rgba(1,87,155,0.2)', boxShadow:'0 4px 16px -6px rgba(1,87,155,0.18)' }}>
            <div className="flex items-center gap-2 text-xs font-bold text-ethio-muted uppercase tracking-wide mb-3">
              <ShieldCheck size={13} style={{ color:'#01579B' }} /> {selectedMethod.detail}
            </div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-2xl font-black text-ethio-ink tracking-widest select-all">
                {selectedMethod.value}
              </span>
              <button type="button" onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  padding:'7px 14px',
                  background: copied ? '#01579B' : '#ffffff',
                  color: copied ? '#fff' : '#01579B',
                  border:'1.5px solid rgba(1,87,155,0.25)',
                  boxShadow:'0 1px 4px rgba(1,87,155,0.1)',
                }}>
                {copied ? <><Check size={12} />Copied</> : <><Copy size={12} />Copy</>}
              </button>
            </div>
            <p className="text-xs text-ethio-muted leading-relaxed">
              Send exactly <strong className="text-ethio-ink">ETB {total.toLocaleString()}</strong> to the{' '}
              {selectedMethod.id==='telebirr' ? 'phone number' : 'account number'} above,
              then upload a screenshot of the confirmation below.
            </p>
          </div>
        )}

        {/* ── Screenshot upload ── */}
        {isPaid && (
          <div className="mb-6">
            <p className="text-sm font-bold text-ethio-ink mb-1">
              Payment screenshot <span style={{ color:'#EF4444' }}>*</span>
            </p>
            <p className="text-xs text-ethio-muted mb-3">
              Upload a screenshot of your transfer confirmation as proof of payment.
            </p>
            <input ref={screenshotRef} type="file" accept="image/*" className="sr-only" onChange={handleScreenshot} />

            {screenshotPrev ? (
              <div className="rounded-card-xl overflow-hidden border"
                style={{ borderColor:'rgba(1,87,155,0.2)', boxShadow:'0 2px 12px rgba(1,87,155,0.08)' }}>
                <img src={screenshotPrev} alt="Payment screenshot" className="w-full max-h-64 object-contain" />
                <div className="px-4 py-3 flex items-center gap-2 border-t border-ethio-border"
                  style={{ background:'#DCFCE7' }}>
                  <CheckCircle2 size={14} style={{ color:'#166534', flexShrink:0 }} />
                  <span className="text-xs text-green-700 font-medium truncate flex-1">{screenshot?.name}</span>
                  <button type="button" onClick={() => screenshotRef.current?.click()}
                    className="text-xs font-semibold text-ethio-primary shrink-0">Change</button>
                  <button type="button" onClick={removeScreenshot}
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all"
                    style={{ background:'#FEE2E2', color:'#DC2626' }}
                    onMouseEnter={e=>{e.currentTarget.style.background='#DC2626';e.currentTarget.style.color='#fff'}}
                    onMouseLeave={e=>{e.currentTarget.style.background='#FEE2E2';e.currentTarget.style.color='#DC2626'}}>
                    <X size={12} />
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => screenshotRef.current?.click()}
                className="w-full flex flex-col items-center gap-3 py-10 rounded-card-xl border-2 border-dashed cursor-pointer transition-all duration-200"
                style={{ borderColor:'#B3D9F5', background:'#F5FAFF' }}
                onMouseEnter={e=>{e.currentTarget.style.borderColor='#29B6F6';e.currentTarget.style.background='#E3F2FD'}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor='#B3D9F5';e.currentTarget.style.background='#F5FAFF'}}>
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background:'#E3F2FD' }}>
                  <Upload size={22} style={{ color:'#01579B' }} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-ethio-ink">Click to upload screenshot</p>
                  <p className="text-xs text-ethio-muted mt-0.5">JPG, PNG or WebP · max 10 MB</p>
                </div>
              </button>
            )}
          </div>
        )}

        {/* ── Submit button ── */}
        <button onClick={handlePublish}
          disabled={loading || (isPaid && !screenshot)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold text-white transition-all duration-200 hover:-translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          style={{
            padding:'14px',
            background:'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)',
            boxShadow:'0 4px 18px -4px rgba(1,87,155,0.5), inset 0 1px 0 rgba(255,255,255,0.15)',
          }}>
          {loading ? (
            <><span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {isUpgrade ? 'Upgrading…' : 'Publishing…'}</>
          ) : isPaid ? (
            <><CreditCard size={15} /> {isUpgrade ? `Upgrade to ${selectedPlan.label} · ETB ${total.toLocaleString()}` : `Pay ETB ${total.toLocaleString()} & Submit`}</>
          ) : (
            <><CheckCircle2 size={15} /> {isUpgrade ? 'Save Listing Changes' : 'Submit listing — Free'}</>
          )}
        </button>

        {isPaid && !screenshot && (
          <p className="text-center text-xs text-ethio-muted mt-2">
            Upload your payment screenshot to enable the upgrade submit button.
          </p>
        )}
        {!isPaid && (
          <p className="text-center text-xs text-ethio-muted mt-3">
            {isUpgrade ? 'Your listing updates will be saved immediately.' : 'Your listing will be published immediately.'}
          </p>
        )}

      </main>
    </div>
  )
}
