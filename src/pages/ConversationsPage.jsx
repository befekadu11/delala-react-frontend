import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, ArrowRight, Inbox, MessageSquare } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getConversations, getMessages } from '../services/chatService.js'
import { getListings, getPropertyTypes, getLocations } from '../services/propertyService.js'
import { parseDRFError } from '../services/api.js'
import { propertyLabel } from '../utils/propertyLabel.js'

export default function ConversationsPage() {
  const { user } = useAuth()
  const [convs,    setConvs]   = useState([])
  const [loading,  setLoading] = useState(true)
  const [error,    setError]   = useState('')

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setLoading(true)
    setError('')

    // Fetch conversations + listings (for thumbnails/titles) + messages (for last message preview)
    // + property-type/location reference lists (to resolve raw FK IDs — see propertyLabel.js)
    Promise.all([getConversations(), getListings(), getMessages(), getPropertyTypes(), getLocations()])
      .then(([convData, listingsData, messagesData, typesData, locsData]) => {
        if (cancelled) return
        const listings  = Array.isArray(listingsData)  ? listingsData  : []
        const messages  = Array.isArray(messagesData)  ? messagesData  : []
        const convList  = Array.isArray(convData)       ? convData      : []
        const typeMap   = Object.fromEntries((Array.isArray(typesData) ? typesData : []).map(t => [t.id, t.name]))
        const locMap    = Object.fromEntries((Array.isArray(locsData)  ? locsData  : []).map(l => [l.id, l.neighborhood || l.sub_city || '']))

        const enriched = convList.map(c => {
          // Resolve the listing this conversation is about
          const listing = listings.find(
            l => String(l.id) === String(c.property_listing) ||
                 String(l.id) === String(c.property_listing?.id)
          )
          // Find messages for this conversation, pick the latest
          const convMessages = messages
            .filter(m => String(m.conversation) === String(c.id))
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          const lastMsg = convMessages[0]
          const unread  = convMessages.filter(
            m => !m.is_read && String(m.sender) !== String(user.id)
          ).length

          // Format time
          const timeStr = lastMsg
            ? new Date(lastMsg.created_at).toLocaleDateString('en-ET', { month: 'short', day: 'numeric' })
            : new Date(c.created_at).toLocaleDateString('en-ET', { month: 'short', day: 'numeric' })

          const otherPerson = String(c.customer) === String(user.id) ? c.owner_name : c.customer_name

          return {
            id:          c.id,
            listingId:   listing?.id || c.property_listing,
            title:       listing ? propertyLabel(listing, typeMap, locMap) : 'Property',
            img:         listing?.primary_image?.image_url || '',
            agent:       otherPerson || 'Property owner',
            lastMessage: lastMsg?.content || 'Start a conversation…',
            time:        timeStr,
            unread,
          }
        })
        setConvs(enriched)
      })
      .catch(err => { if (!cancelled) setError(parseDRFError(err)) })
      .finally(()  => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [user])

  return (
    <div className="page-shell min-h-screen bg-[linear-gradient(180deg,#f3faff_0%,#ffffff_220px)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-8">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
            <Inbox size={12} /> Messages
          </p>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Your conversations</h1>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <span className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-[#01579B]/20 border-t-[#01579B]" />
            <p className="text-sm text-slate-500">Loading conversations…</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-[24px] border border-red-100 bg-red-50 px-6 py-16 text-center">
            <p className="mb-4 text-base font-semibold text-red-600">Could not load conversations</p>
            <button onClick={() => window.location.reload()}
              className="rounded-full bg-[#01579B] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:bg-[#013d6e]">Try again</button>
          </div>
        )}

        {!loading && !error && convs.length === 0 && (
          <div className="rounded-[24px] border border-dashed border-slate-200 bg-white py-16 text-center text-slate-500">
            <MessageSquare size={40} className="mx-auto mb-4 text-slate-300" />
            <p className="text-lg font-semibold text-slate-700">No conversations yet</p>
            <p className="mt-1 text-sm">Contact a seller from a listing to start chatting.</p>
          </div>
        )}

        {!loading && !error && convs.length > 0 && (
          <div className="space-y-3">
            {convs.map(c => (
              <Link
                key={c.id}
                to={`/chat/${c.listingId}`}
                className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-sky-200 hover:shadow-md"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sky-100 ring-1 ring-sky-200">
                  {c.img ? <img src={c.img} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full bg-gradient-to-br from-sky-100 to-sky-200" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900 truncate">{c.title}</p>
                    <span className="shrink-0 text-xs text-slate-500">{c.time}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    with <span className="font-semibold text-slate-700">{c.agent}</span>
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{c.lastMessage}</p>
                </div>
                {c.unread > 0 && (
                  <div className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#01579B] text-xs font-bold text-white">
                    {c.unread > 9 ? '9+' : c.unread}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
