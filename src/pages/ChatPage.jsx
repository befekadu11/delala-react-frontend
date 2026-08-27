import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Send, ArrowLeft, Phone, CheckCheck, MessageCircle,
  MapPin, Bed, Bath, ShieldCheck, Building2,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import { useAuth, resolveAvatarUrl } from '../context/AuthContext.jsx'
import { getListing, getPropertyTypes, getLocations } from '../services/propertyService.js'
import {
  getConversations, createConversation,
  getMessages, sendMessage, markMessageRead,
} from '../services/chatService.js'
import { parseDRFError } from '../services/api.js'
import { getUserProfile } from '../services/userService.js'
import { formatPrice } from '../data/properties.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus.js'

function fmtTime(iso) {
  if (!iso) {
    const d = new Date()
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
  }
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diff = (now - d) / 1000
  if (diff < 60)       return 'Just now'
  if (diff < 3600)     return `${Math.floor(diff/60)}m ago`
  if (diff < 86400)    return fmtTime(iso)
  return d.toLocaleDateString('en-ET', { month:'short', day:'numeric' })
}

export default function ChatPage() {
  const { propertyId } = useParams()
  const { user }       = useAuth()
  const bottomRef      = useRef(null)
  const inputRef       = useRef(null)

  const [listing,   setListing]   = useState(null)
  const [convId,    setConvId]    = useState(null)
  const [messages,  setMessages]  = useState([])
  const [input,     setInput]     = useState('')
  const [loading,   setLoading]   = useState(true)
  const [sending,   setSending]   = useState(false)
  const [error,     setError]     = useState('')

  const [otherPerson, setOtherPerson] = useState({
    name:     'Participant',
    role:     'User',
    avatar:   null,
    phone:    '',
    verified: false,
  })

  const normListing = (l, typeMap={}, locMap={}) => {
    const prop = l.property || {}
    const loc  = (typeof prop.location==='object' ? prop.location : null) || {}
    const ownerId = prop.owner?.id ?? prop.owner ?? l.ownerId ?? l.owner
    const savedOwnerAvatar = ownerId ? localStorage.getItem(`ethiodelala_avatar_${ownerId}`) : null
    const rawOwnerAvatar = prop.owner?.profile?.profile_picture || prop.owner?.profile_picture || prop.owner?.avatar_url || prop.owner?.avatarUrl || l.owner_avatar || savedOwnerAvatar || null
    const ownerAvatar = resolveAvatarUrl(rawOwnerAvatar)

    const n = {
      ...l,
      listing:     l.listing_type || '',
      type:        prop.property_type?.name || typeMap[prop.property_type] || '',
      loc:         loc.sub_city || loc.neighborhood || locMap[prop.location] || '',
      img:         l.primary_image?.image_url || '',
      agent:       prop.owner?.full_name || l.owner_name || 'Property Owner',
      agentAvatar: ownerAvatar,
      verified:    prop.owner?.phone_verified ?? l.is_verified ?? false,
      agentPhone:  prop.owner?.phone_number || l.owner_phone || '',
      price:       l.price || 0,
      beds:        prop.bedrooms ?? 0,
      baths:       prop.bathrooms ?? 0,
    }
    n.title = propertyLabel(n)
    return n
  }

  useEffect(() => {
    if (!user || !propertyId) return
    let cancelled = false
    setLoading(true); setError('')

    Promise.all([getListing(propertyId), getPropertyTypes(), getLocations(), getConversations()])
      .then(async ([listingData, tData, locData, convsData]) => {
        if (cancelled) return
        const typeMap = Object.fromEntries((Array.isArray(tData)?tData:[]).map(t=>[t.id,t.name]))
        const locMap  = Object.fromEntries((Array.isArray(locData)?locData:[]).map(l=>[l.id,l.neighborhood||l.sub_city||'']))
        const nListing = normListing(listingData, typeMap, locMap)
        setListing(nListing)

        const listingOwnerId = listingData.owner || listingData.property?.owner?.id || listingData.property?.owner
        const isOwner = String(listingOwnerId) === String(user.id)

        const convs = Array.isArray(convsData) ? convsData : []
        const existing = convs.find(
          c => String(c.property_listing) === String(propertyId) || String(c.property_listing?.id) === String(propertyId)
        )

        let cid
        if (existing) {
          cid = existing.id
          if (isOwner) {
            // customer may be a bare integer FK — try to resolve it
            const custId = existing.customer?.id ?? existing.customer
            const savedCustAvatar = custId ? localStorage.getItem(`ethiodelala_avatar_${custId}`) : null
            const rawCustAvatar = existing.customer?.profile?.profile_picture
              || existing.customer?.profile_picture
              || existing.customer?.avatar_url
              || existing.customer_avatar
              || savedCustAvatar
              || null

            // If customer is a bare ID (not a nested object), fetch the profile
            const isBareCustId = custId && typeof existing.customer !== 'object'
            let custProfile = null
            if (isBareCustId) {
              custProfile = await getUserProfile(custId)
            }

            setOtherPerson({
              name:     existing.customer?.full_name || existing.customer_name
                          || custProfile?.full_name || 'Interested Buyer',
              role:     'Interested Buyer',
              avatar:   resolveAvatarUrl(
                          rawCustAvatar
                          || custProfile?.profile_picture
                          || null
                        ),
              phone:    existing.customer?.phone_number || existing.customer_phone
                          || custProfile?.phone_number || '',
              verified: existing.customer?.phone_verified
                          ?? custProfile?.phone_verified
                          ?? false,
            })
          } else {
            setOtherPerson({
              name:     nListing.agent,
              role:     'Property Owner',
              avatar:   resolveAvatarUrl(nListing.agentAvatar),
              phone:    nListing.agentPhone,
              verified: nListing.verified,
            })
          }
        } else {
          if (isOwner) {
            setError('You own this listing and there are no active inquiries on it yet.')
            setLoading(false)
            return
          }
          if (listingData.status && listingData.status !== 'published') {
            setError('This listing is not currently available for messaging.')
            setLoading(false)
            return
          }
          const nc = await createConversation({ property_listing: propertyId })
          cid = nc.id
          setOtherPerson({
            name:     nListing.agent,
            role:     'Property Owner',
            avatar:   nListing.agentAvatar,
            phone:    nListing.agentPhone,
            verified: nListing.verified,
          })
        }

        if (cancelled) return
        setConvId(cid)

        const allMsgs = await getMessages()
        if (cancelled) return
        const mine = (Array.isArray(allMsgs) ? allMsgs : [])
          .filter(m => String(m.conversation) === String(cid))
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        setMessages(mine)
        mine.filter(m => !m.is_read && String(m.sender) !== String(user.id))
            .forEach(m => markMessageRead(m.id).catch(() => {}))
      })
      .catch(err => { if (!cancelled) setError(parseDRFError(err)) })
      .finally(()  => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [propertyId, user])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:'smooth' })
  }, [messages])

  const fetchMessages = useCallback(async () => {
    if (!convId) return
    try {
      const allMsgs = await getMessages()
      const mine = (Array.isArray(allMsgs)?allMsgs:[])
        .filter(m=>String(m.conversation)===String(convId))
        .sort((a,b)=>new Date(a.created_at)-new Date(b.created_at))
      setMessages(mine)
      mine.filter(m=>!m.is_read && String(m.sender)!==String(user?.id))
          .forEach(m=>markMessageRead(m.id).catch(()=>{}))
    } catch {}
  }, [convId, user])

  useRefetchOnFocus(fetchMessages, 0)
  useEffect(() => {
    if (!convId) return
    const iv = setInterval(fetchMessages, 15000)
    return () => clearInterval(iv)
  }, [convId, fetchMessages])

  const send = useCallback(async () => {
    const text = input.trim()
    if (!text || !convId || sending) return
    setSending(true)
    const optimistic = { id:`tmp-${Date.now()}`, conversation:convId, sender:user.id, content:text, is_read:false, created_at:new Date().toISOString(), _sending:true }
    setMessages(prev=>[...prev, optimistic])
    setInput('')
    inputRef.current?.focus()
    try {
      const saved = await sendMessage({ conversation:convId, content:text })
      setMessages(prev=>prev.map(m=>m.id===optimistic.id ? {...saved,_sending:false} : m))
    } catch {
      setMessages(prev=>prev.filter(m=>m.id!==optimistic.id))
    } finally { setSending(false) }
  }, [input, convId, sending, user])

  const handleKey = (e) => {
    if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  /* ── Loading ── */
  if (loading) return (
    <div className="min-h-screen flex flex-col" style={{ background:'#F5FAFF' }}>
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <span className="inline-block w-10 h-10 border-4 border-ethio-primary/15 border-t-ethio-primary rounded-full animate-spin" />
        <p className="text-sm text-ethio-muted">Loading chat… first load may take 30–60 s</p>
      </div>
    </div>
  )

  /* ── Error ── */
  if (error || !listing) return (
    <div className="min-h-screen flex flex-col" style={{ background:'#F5FAFF' }}>
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-2"
          style={{ background:'#E3F2FD' }}>
          <MessageCircle size={28} style={{ color:'#01579B' }} />
        </div>
        <p className="text-base font-bold text-ethio-ink">{error||'Listing not found'}</p>
        <Link to="/properties"
          className="inline-flex items-center gap-2 rounded-full text-sm font-semibold text-white transition-all hover:-translate-y-px"
          style={{ padding:'10px 20px', background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)' }}>
          <ArrowLeft size={14} /> Browse properties
        </Link>
      </div>
    </div>
  )

  const isRent = listing.listing === 'rent'

  return (
    <div className="min-h-screen flex flex-col" style={{ background:'#F5FAFF' }}>
      <Navbar />

      <div className="flex-1 mx-auto w-full max-w-2xl px-4 py-5 sm:px-6 flex flex-col gap-3">

        {/* ── User (Participant) Header Card ── */}
        <div className="rounded-card-xl border border-ethio-border px-4 py-3.5 flex items-center justify-between gap-3"
          style={{ background:'#ffffff', boxShadow:'0 2px 12px rgba(1,87,155,0.07)' }}>
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/conversations"
              className="flex items-center justify-center rounded-full shrink-0 transition-all"
              style={{ width:34, height:34, background:'#F5FAFF', border:'1.5px solid #D6E8F7', color:'#546E7A', textDecoration:'none' }}
              title="Back to all conversations">
              <ArrowLeft size={16} />
            </Link>

            {/* User Avatar */}
            <div className="relative shrink-0">
              <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-base font-black shrink-0 overflow-hidden"
                style={{ background:'linear-gradient(135deg, #01579B 0%, #29B6F6 100%)', boxShadow:'0 3px 10px -3px rgba(1,87,155,0.4)' }}>
                {otherPerson.avatar
                  ? <img src={otherPerson.avatar} alt={otherPerson.name} className="w-full h-full object-cover" />
                  : otherPerson.name?.[0]?.toUpperCase() ?? 'U'}
              </div>
              {otherPerson.verified && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border-2 border-white"
                  style={{ background:'#16A34A' }}>
                  <ShieldCheck size={10} className="text-white" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-ethio-ink truncate">{otherPerson.name}</p>
                {otherPerson.verified && (
                  <span className="badge badge-verified flex items-center gap-1 text-[10px] py-0.5">
                    <ShieldCheck size={10} /> Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-ethio-muted font-medium">{otherPerson.role}</p>
            </div>
          </div>

          {/* Quick Call */}
          {otherPerson.phone && (
            <a href={`tel:${otherPerson.phone}`}
              className="flex items-center justify-center rounded-full shrink-0 transition-all hover:scale-105"
              style={{ width:38, height:38, background:'#DCFCE7', color:'#166534', textDecoration:'none' }}
              title={`Call ${otherPerson.name} (${otherPerson.phone})`}>
              <Phone size={16} />
            </a>
          )}
        </div>

        {/* ── Attached Property Context Bar ── */}
        <div className="rounded-card-xl border border-sky-100 overflow-hidden px-3.5 py-2.5 flex items-center gap-3"
          style={{ background:'linear-gradient(135deg, #F0F9FF 0%, #FFFFFF 100%)', boxShadow:'0 1px 4px rgba(1,87,155,0.04)' }}>
          {/* Thumbnail */}
          <div className="rounded-card overflow-hidden shrink-0"
            style={{ width:44, height:34, background:'#E3F2FD' }}>
            {listing.img
              ? <img src={listing.img} alt="" className="w-full h-full object-cover" />
              : <Building2 size={16} style={{ color:'#B3D9F5', margin:'8px auto 0', display:'block' }} />}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800 truncate leading-tight">
              Re: {listing.title}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs font-bold text-[#01579B]">
                {formatPrice(Number(listing.price)||0, listing.listing)}
              </span>
              {isRent && <span className="text-[10px] text-slate-500">/mo</span>}
              {listing.loc && (
                <span className="text-[10px] text-slate-500 flex items-center gap-0.5 truncate">
                  <MapPin size={10} className="text-sky-600 shrink-0" /> {listing.loc}
                </span>
              )}
            </div>
          </div>

          <Link to={`/property/${listing.id}`}
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100/70 transition shrink-0">
            View listing →
          </Link>
        </div>

        {/* ── Messages ── */}
        <div className="flex-1 rounded-card-xl border border-ethio-border overflow-y-auto flex flex-col gap-2 p-4"
          style={{
            background:'#ffffff',
            boxShadow:'0 2px 12px rgba(1,87,155,0.07)',
            minHeight:300,
            maxHeight:'calc(100vh - 420px)',
          }}>

          {messages.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background:'#E3F2FD' }}>
                <MessageCircle size={26} style={{ color:'#01579B' }} />
              </div>
              <p className="text-sm font-semibold text-ethio-ink">No messages yet</p>
              <p className="text-xs text-ethio-muted">Say hello to start the conversation with {otherPerson.name}!</p>
            </div>
          )}

          {messages.map((msg, idx) => {
            const isMe = String(msg.sender) === String(user.id)
            const prevMsg = messages[idx - 1]
            const showDate = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString()
            const senderAvatar = isMe
              ? resolveAvatarUrl(user?.profile_picture || user?.avatarUrl || user?.avatar_url)
              : resolveAvatarUrl(msg.sender_avatar || otherPerson.avatar || listing.agentAvatar)
            const initial = isMe
              ? (user?.name?.[0]?.toUpperCase() ?? 'U')
              : (otherPerson.name?.[0]?.toUpperCase() ?? 'U')

            return (
              <div key={msg.id}>
                {/* Date separator */}
                {showDate && msg.created_at && (
                  <div className="flex items-center gap-3 my-3">
                    <div className="flex-1 h-px" style={{ background:'#E3F2FD' }} />
                    <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full"
                      style={{ background:'#F0F8FF', color:'#78909C', border:'1px solid #D6E8F7' }}>
                      {new Date(msg.created_at).toLocaleDateString('en-ET', { weekday:'short', month:'short', day:'numeric' })}
                    </span>
                    <div className="flex-1 h-px" style={{ background:'#E3F2FD' }} />
                  </div>
                )}

                <div className="flex items-end gap-2" style={{
                  flexDirection: isMe ? 'row-reverse' : 'row',
                  opacity: msg._sending ? 0.65 : 1,
                  transition:'opacity 0.2s',
                }}>
                  {/* Avatar */}
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0 overflow-hidden"
                    style={{ background: isMe ? 'linear-gradient(135deg,#29B6F6,#01579B)' : 'linear-gradient(135deg,#01579B,#013d6e)', boxShadow:'0 2px 6px -1px rgba(1,87,155,0.3)' }}>
                    {senderAvatar
                      ? <img src={senderAvatar} alt="" className="w-full h-full object-cover" />
                      : initial}
                  </div>

                  {/* Bubble */}
                  <div style={{ maxWidth:'72%' }}>
                    <div style={{
                      padding:'10px 14px',
                      borderRadius: isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      background: isMe
                        ? 'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)'
                        : '#F0F8FF',
                      color: isMe ? '#ffffff' : '#0D1B2A',
                      fontSize:14, lineHeight:'1.55',
                      boxShadow: isMe
                        ? '0 2px 8px -2px rgba(1,87,155,0.35)'
                        : '0 1px 4px rgba(1,87,155,0.07)',
                      border: isMe ? 'none' : '1px solid #D6E8F7',
                      wordBreak:'break-word',
                    }}>
                      {msg.content}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1"
                      style={{ justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                      <span style={{ fontSize:10, color:'#78909C' }}>{fmtTime(msg.created_at)}</span>
                      {isMe && (
                        <CheckCheck size={12} style={{ color: msg.is_read ? '#16A34A' : '#78909C' }} />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>

        {/* ── Input bar ── */}
        <div className="rounded-card-xl border border-ethio-border flex items-end gap-3 p-3"
          style={{ background:'#ffffff', boxShadow:'0 2px 12px rgba(1,87,155,0.07)' }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e=>setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Type a message… (Enter to send)"
            rows={1}
            style={{
              flex:1, border:'none', outline:'none', resize:'none',
              fontSize:14, lineHeight:'1.55', color:'#0D1B2A',
              background:'transparent', fontFamily:'inherit',
              maxHeight:120, overflowY:'auto',
              padding:'6px 4px',
            }}
          />
          <button onClick={send} disabled={!input.trim() || sending}
            className="flex items-center justify-center rounded-full shrink-0 transition-all"
            style={{
              width:42, height:42,
              background: input.trim() && !sending
                ? 'linear-gradient(145deg, #0d6da5, #01579B)'
                : '#E3F2FD',
              color: input.trim() && !sending ? '#fff' : '#B3D9F5',
              border:'none', cursor: input.trim() && !sending ? 'pointer' : 'not-allowed',
              boxShadow: input.trim() && !sending
                ? '0 4px 14px -4px rgba(1,87,155,0.45)'
                : 'none',
              transform: input.trim() && !sending ? 'scale(1)' : 'scale(0.95)',
              transition:'all 0.2s',
            }}
            aria-label="Send message">
            {sending
              ? <span className="inline-block w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
              : <Send size={16} />}
          </button>
        </div>

      </div>
    </div>
  )
}
