import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageCircle, ArrowRight, Inbox, MessageSquare,
  CheckCheck, Building2, RefreshCw,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getConversations, getMessages } from '../services/chatService.js'
import { getListings, getPropertyTypes, getLocations } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { propertyLabel } from '../utils/propertyLabel.js'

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
    Promise.all([getConversations(), getListings(), getMessages(), getPropertyTypes(), getLocations()])
      .then(([convData, listingsData, messagesData, typesData, locsData]) => {
        const listings = Array.isArray(listingsData)  ? listingsData  : []
        const messages = Array.isArray(messagesData)  ? messagesData  : []
        const convList = Array.isArray(convData)       ? convData      : []
        const typeMap  = Object.fromEntries((Array.isArray(typesData)?typesData:[]).map(t=>[t.id,t.name]))
        const locMap   = Object.fromEntries((Array.isArray(locsData)?locsData:[]).map(l=>[l.id,l.neighborhood||l.sub_city||'']))

        const enriched = convList.map(c => {
          const listing = listings.find(l =>
            String(l.id)===String(c.property_listing) || String(l.id)===String(c.property_listing?.id)
          )
          const convMessages = messages
            .filter(m=>String(m.conversation)===String(c.id))
            .sort((a,b)=>new Date(b.created_at)-new Date(a.created_at))
          const lastMsg = convMessages[0]
          const unread  = convMessages.filter(m=>!m.is_read && String(m.sender)!==String(user.id)).length

          const isCustomer   = String(c.customer)===String(user.id)
          const otherPerson  = isCustomer ? c.owner_name : c.customer_name
          const propOwner    = listing?.property?.owner || listing?.owner || {}
          const otherAvatar  = isCustomer
            ? (c.owner_avatar || propOwner.avatar_url || propOwner.avatarUrl || listing?.owner_avatar || null)
            : (c.customer_avatar || c.customer?.avatar_url || null)

          return {
            id:          c.id,
            listingId:   listing?.id || c.property_listing,
            title:       listing ? propertyLabel(listing, typeMap, locMap) : 'Property',
            img:         listing?.primary_image?.image_url || '',
            agent:       otherPerson || 'Property owner',
            otherAvatar,
            lastMessage: lastMsg?.content || 'Start a conversation…',
            lastMsgTime: lastMsg?.created_at || c.created_at,
            unread,
            isMe:        lastMsg ? String(lastMsg.sender)===String(user.id) : false,
          }
        }).sort((a,b)=>new Date(b.lastMsgTime)-new Date(a.lastMsgTime))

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
            <Inbox size={11} /> MESSAGES
          </div>
          <h1 className="text-2xl font-black tracking-tight text-ethio-ink" style={{ letterSpacing:'-0.025em' }}>
            Your conversations
          </h1>
          <p className="text-sm text-ethio-muted mt-1">All your property chats in one place.</p>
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
            <p className="text-sm text-ethio-muted mb-6">Contact a seller from a listing to start chatting.</p>
            <Link to="/properties"
              className="inline-flex items-center gap-2 rounded-full text-sm font-semibold text-white transition-all hover:-translate-y-px"
              style={{ padding:'10px 20px', background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 4px 14px -4px rgba(1,87,155,0.45)' }}>
              Browse properties <ArrowRight size={14} />
            </Link>
          </div>
        )}

        {/* Conversation list */}
        {!loading && !error && convs.length > 0 && (
          <div className="space-y-2">
            {convs.map(c => (
              <Link key={c.id} to={`/chat/${c.listingId}`}
                className="flex items-center gap-4 rounded-card-xl border overflow-hidden transition-all duration-200 group"
                style={{
                  background:'#ffffff',
                  borderColor:'#D6E8F7',
                  padding:'14px 16px',
                  textDecoration:'none',
                  boxShadow:'0 1px 4px rgba(1,87,155,0.05)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor='rgba(1,87,155,0.25)'
                  e.currentTarget.style.boxShadow='0 4px 16px rgba(1,87,155,0.1)'
                  e.currentTarget.style.transform='translateY(-1px)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor='#D6E8F7'
                  e.currentTarget.style.boxShadow='0 1px 4px rgba(1,87,155,0.05)'
                  e.currentTarget.style.transform='translateY(0)'
                }}>

                {/* Property thumbnail */}
                <div className="rounded-card overflow-hidden shrink-0"
                  style={{ width:60, height:54, background:'#E3F2FD' }}>
                  {c.img
                    ? <img src={c.img} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center">
                        <Building2 size={18} style={{ color:'#B3D9F5' }} />
                      </div>}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm font-bold text-ethio-ink truncate leading-tight">{c.title}</p>
                    <span className="text-[10px] text-ethio-muted shrink-0 mt-0.5 font-medium">{fmtTime(c.lastMsgTime)}</span>
                  </div>

                  {/* Sender info */}
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-4 h-4 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-[8px] font-bold text-white"
                      style={{ background:'linear-gradient(135deg,#01579B,#29B6F6)' }}>
                      {c.otherAvatar
                        ? <img src={c.otherAvatar} alt="" className="w-full h-full object-cover" />
                        : c.agent?.[0]?.toUpperCase() ?? 'U'}
                    </div>
                    <p className="text-xs text-ethio-muted">
                      <span className="font-semibold text-ethio-ink">{c.agent}</span>
                    </p>
                  </div>

                  {/* Last message */}
                  <div className="flex items-center gap-1.5">
                    {c.isMe && <CheckCheck size={11} style={{ color:'#78909C', flexShrink:0 }} />}
                    <p className="text-xs text-ethio-muted truncate"
                      style={{ fontWeight: c.unread > 0 ? 600 : 400, color: c.unread > 0 ? '#0D1B2A' : '#78909C' }}>
                      {c.lastMessage}
                    </p>
                  </div>
                </div>

                {/* Unread badge / arrow */}
                <div className="shrink-0 flex flex-col items-center gap-2">
                  {c.unread > 0 ? (
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-black text-white"
                      style={{ background:'linear-gradient(145deg,#0d6da5,#01579B)', boxShadow:'0 2px 8px -2px rgba(1,87,155,0.5)' }}>
                      {c.unread > 9 ? '9+' : c.unread}
                    </span>
                  ) : (
                    <ArrowRight size={15} style={{ color:'#B3D9F5', transition:'transform 0.2s' }}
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
