import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageCircle, ArrowRight, Inbox, MessageSquare,
  CheckCheck, Building2, RefreshCw,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { useAuth, resolveAvatarUrl } from '../context/AuthContext.jsx'
import { getConversations, getMessages } from '../services/chatService.js'
import { getListings, getPropertyTypes, getLocations } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { propertyLabel } from '../utils/propertyLabel.js'
import { getUserProfiles } from '../services/userService.js'

function fmtTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diff = (now - d) / 1000
  if (diff < 60)    return 'Just now'
  if (diff < 3600)  return `${Math.floor(diff/60)}m ago`
  if (diff < 86400) return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
  return d.toLocaleDateString('en-ET', { month:'short', day:'numeric' })
}

export default function ConversationsPage() {
  const { user } = useAuth()
  const [convs,    setConvs]   = useState([])
  const [loading,  setLoading] = useState(true)
  const [error,    setError]   = useState('')

  const load = () => {
    if (!user) return
    setLoading(true); setError('')
    Promise.all([getConversations(), getMessages(), getListings(), getPropertyTypes(), getLocations()])
      .then(async ([convData, messagesData, listingsData, typesData, locsData]) => {
        const listings = Array.isArray(listingsData)  ? listingsData  : []
        const messages = Array.isArray(messagesData)  ? messagesData  : []
        const convList = Array.isArray(convData)       ? convData      : []
        const typeMap  = Object.fromEntries((Array.isArray(typesData)?typesData:[]).map(t=>[t.id,t.name]))
        const locMap   = Object.fromEntries((Array.isArray(locsData)?locsData:[]).map(l=>[l.id,l.neighborhood||l.sub_city||'']))

        // Collect every bare user ID (not a nested object) across all conversations
        // so we can batch-fetch them all in parallel before building enriched rows.
        const bareIds = new Set()
        convList.forEach(c => {
          const custId  = c.customer?.id  ?? c.customer
          const ownerId = c.owner?.id     ?? c.owner
          if (custId  && typeof c.customer !== 'object') bareIds.add(String(custId))
          if (ownerId && typeof c.owner    !== 'object') bareIds.add(String(ownerId))
        })
        // Batch-fetch all bare IDs in parallel (getUserProfiles deduplicates + caches)
        const profileMap = await getUserProfiles([...bareIds])

        const enriched = convList.map(c => {
          const listing = listings.find(l =>
            String(l.id) === String(c.property_listing) || String(l.id) === String(c.property_listing?.id)
          )
          const convMessages = messages
            .filter(m => String(m.conversation) === String(c.id))
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          const lastMsg = convMessages[0]
          const unread  = convMessages.filter(m => !m.is_read && String(m.sender) !== String(user.id)).length

          const isCustomer = String(c.customer?.id ?? c.customer) === String(user.id)
          const propOwner  = listing?.property?.owner || listing?.owner || {}

          // Resolve the other user — try nested object, then fetched profile, then fallback
          const otherUserId = isCustomer
            ? String(c.owner?.id     ?? c.owner     ?? propOwner.id ?? '')
            : String(c.customer?.id  ?? c.customer  ?? '')
          const fetchedProfile = otherUserId ? profileMap.get(otherUserId) : null

          const otherPersonName = isCustomer
            ? (c.owner?.full_name      || c.owner_name  || propOwner.full_name
               || fetchedProfile?.full_name || 'Property Owner')
            : (c.customer?.full_name   || c.customer_name
               || fetchedProfile?.full_name || 'Interested Buyer')

          const otherPersonRole = isCustomer ? 'Property Owner' : 'Interested Buyer'

          const savedOtherAvatar = otherUserId
            ? localStorage.getItem(`ethiodelala_avatar_${otherUserId}`)
            : null

          const rawOtherAvatar = isCustomer
            ? (c.owner?.profile?.profile_picture || c.owner?.profile_picture
               || c.owner?.avatar_url || c.owner?.avatarUrl
               || propOwner.profile?.profile_picture || propOwner.profile_picture
               || propOwner.avatar_url || propOwner.avatarUrl
               || c.owner_avatar || listing?.owner_avatar
               || fetchedProfile?.profile_picture
               || savedOtherAvatar || null)
            : (c.customer?.profile?.profile_picture || c.customer?.profile_picture
               || c.customer?.avatar_url || c.customer?.avatarUrl
               || c.customer_avatar
               || fetchedProfile?.profile_picture
               || savedOtherAvatar || null)

          const otherAvatar = resolveAvatarUrl(rawOtherAvatar)

          return {
            id:             c.id,
            listingId:      listing?.id || (typeof c.property_listing === 'object' ? c.property_listing?.id : c.property_listing),
            title:          listing ? propertyLabel(listing, typeMap, locMap) : 'Property',
            img:            listing?.primary_image?.image_url || '',
            otherPersonName,
            otherPersonRole,
            otherAvatar,
            lastMessage:    lastMsg?.content || 'Start a conversation…',
            lastMsgTime:    lastMsg?.created_at || c.created_at,
            unread,
            isMe:           lastMsg ? String(lastMsg.sender) === String(user.id) : false,
          }
        }).sort((a, b) => new Date(b.lastMsgTime) - new Date(a.lastMsgTime))

        setConvs(enriched)
      })
      .catch(err => setError(parseDRFError(err)))
      .finally(() => setLoading(false))
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [user])

  return (
    <div className="min-h-screen" style={{ background:'linear-gradient(180deg, #F0F8FF 0%, #ffffff 240px)' }}>
      <Navbar />

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">

        {/* Header */}
        <div className="mb-8">
          <div className="section-chip mb-3">
            <Inbox size={11} /> DIRECT MESSAGES
          </div>
          <h1 className="text-2xl font-black tracking-tight text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
            Chats &amp; Conversations
          </h1>
          <p className="text-sm text-ethio-muted mt-1">Connect directly with buyers and property owners.</p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <span className="inline-block w-10 h-10 border-4 border-ethio-primary/15 border-t-ethio-primary rounded-full animate-spin" />
            <p className="text-sm text-ethio-muted">Loading conversations…</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-card-2xl border border-red-100 text-center py-16 px-6"
            style={{ background:'#FEF2F2' }}>
            <div className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-4"
              style={{ background:'#FEE2E2' }}>
              <MessageCircle size={24} style={{ color:'#DC2626' }} />
            </div>
            <p className="text-base font-bold text-red-700 mb-2">Could not load conversations</p>
            <p className="text-sm text-red-600/80 mb-6">{error}</p>
            <button onClick={load}
              className="inline-flex items-center gap-2 rounded-full text-sm font-semibold text-white transition-all hover:-translate-y-px"
              style={{ padding:'10px 20px', background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)' }}>
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && convs.length === 0 && (
          <div className="rounded-card-2xl border border-dashed text-center py-20"
            style={{ borderColor:'#D6E8F7', background:'#ffffff' }}>
            <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4"
              style={{ background:'#E3F2FD' }}>
              <MessageSquare size={28} style={{ color:'#01579B' }} />
            </div>
            <p className="text-lg font-bold text-ethio-ink mb-1">No conversations yet</p>
            <p className="text-sm text-ethio-muted mb-6">Contact a property owner to start chatting.</p>
            <Link to="/properties"
              className="inline-flex items-center gap-2 rounded-full text-sm font-semibold text-white transition-all hover:-translate-y-px"
              style={{ padding:'10px 20px', background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)' }}>
              Browse properties <ArrowRight size={14} />
            </Link>
          </div>
        )}

        {/* Conversation list — User Centric */}
        {!loading && !error && convs.length > 0 && (
          <div className="space-y-3">
            {convs.map(c => (
              <Link key={c.id} to={`/chat/${c.listingId}`}
                className="flex items-center gap-4 rounded-card-xl border overflow-hidden transition-all duration-200 group"
                style={{
                  background:'#ffffff',
                  borderColor:'#D6E8F7',
                  padding:'16px',
                  textDecoration:'none',
                  boxShadow:'0 1px 4px rgba(1,87,155,0.05)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor='rgba(1,87,155,0.3)'
                  e.currentTarget.style.boxShadow='0 4px 18px rgba(1,87,155,0.1)'
                  e.currentTarget.style.transform='translateY(-1px)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor='#D6E8F7'
                  e.currentTarget.style.boxShadow='0 1px 4px rgba(1,87,155,0.05)'
                  e.currentTarget.style.transform='translateY(0)'
                }}>

                {/* Participant Avatar */}
                <div className="relative shrink-0">
                  <div className="w-13 h-13 rounded-full overflow-hidden flex items-center justify-center text-sm font-black text-white shadow-md"
                    style={{
                      width: 52, height: 52,
                      background: 'linear-gradient(135deg, #01579B 0%, #29B6F6 100%)',
                      boxShadow: '0 3px 10px -2px rgba(1,87,155,0.35)',
                    }}>
                    {c.otherAvatar ? (
                      <img src={c.otherAvatar} alt={c.otherPersonName} className="w-full h-full object-cover" />
                    ) : (
                      c.otherPersonName?.[0]?.toUpperCase() ?? 'U'
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 truncate">
                      <p className="text-sm font-bold text-ethio-ink truncate">{c.otherPersonName}</p>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                        style={{
                          background: c.otherPersonRole === 'Property Owner' ? '#E0F2FE' : '#F1F5F9',
                          color: c.otherPersonRole === 'Property Owner' ? '#0369A1' : '#475569',
                        }}>
                        {c.otherPersonRole}
                      </span>
                    </div>
                    <span className="text-[11px] text-ethio-muted shrink-0 font-medium">{fmtTime(c.lastMsgTime)}</span>
                  </div>

                  {/* Property context pill */}
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Building2 size={12} style={{ color: '#01579B', flexShrink: 0 }} />
                    <span className="text-xs font-semibold text-sky-900 truncate">
                      Re: {c.title}
                    </span>
                  </div>

                  {/* Last message preview */}
                  <div className="flex items-center gap-1.5">
                    {c.isMe && <CheckCheck size={12} style={{ color:'#78909C', flexShrink:0 }} />}
                    <p className="text-xs truncate"
                      style={{ fontWeight: c.unread > 0 ? 700 : 400, color: c.unread > 0 ? '#0D1B2A' : '#64748B' }}>
                      {c.lastMessage}
                    </p>
                  </div>
                </div>

                {/* Unread badge / arrow */}
                <div className="shrink-0 flex flex-col items-center gap-2">
                  {c.unread > 0 ? (
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-black text-white"
                      style={{ background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 2px 8px -2px rgba(1,87,155,0.5)' }}>
                      {c.unread > 9 ? '9+' : c.unread}
                    </span>
                  ) : (
                    <ArrowRight size={16} style={{ color:'#B3D9F5', transition:'transform 0.2s' }}
                      className="group-hover:translate-x-0.5" />
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

      </main>
      <Footer />
    </div>
  )
}
