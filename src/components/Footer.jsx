import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Mail, MapPin, Phone, MessageCircle, Clock,
  Facebook, Instagram, Twitter, Linkedin, Youtube,
  Apple, Smartphone, ArrowRight, ShieldCheck,
} from 'lucide-react'
import Logo from './Logo.jsx'

const NAV_SECTIONS = [
  {
    title: 'Explore',
    links: [
      { label: 'All Properties',   href: '/properties' },
      { label: 'For Rent',         href: '/properties?listing=rent' },
      { label: 'For Sale',         href: '/properties?listing=sale' },
      { label: 'Verified Agents',  href: '#agents' },
      { label: 'How It Works',     href: '#how-it-works' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us',         href: '#why-ethiodelala' },
      { label: 'Careers',          href: '#' },
      { label: 'Blog',             href: '#' },
      { label: 'Press',            href: '#' },
      { label: 'Contact',          href: '#contact' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help Center',      href: '#help' },
      { label: 'Trust & Safety',   href: '#' },
      { label: 'Terms of Use',     href: '#' },
      { label: 'Privacy Policy',   href: '#' },
      { label: 'FAQs',             href: '#' },
    ],
  },
]

const SOCIALS = [
  { icon: Facebook,  href: '#', label: 'Facebook'  },
  { icon: Instagram, href: '#', label: 'Instagram' },
  { icon: Twitter,   href: '#', label: 'Twitter'   },
  { icon: Linkedin,  href: '#', label: 'LinkedIn'  },
  { icon: Youtube,   href: '#', label: 'YouTube'   },
]

export default function Footer() {
  const [email,      setEmail]      = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const navigate = useNavigate()

  const handleAnchorNav = (href) => {
    if (!href || href === '#') return
    const target = href.startsWith('#') ? href : `#${href.replace(/^#/, '')}`
    if (window.location.pathname === '/') {
      const el = document.querySelector(target)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    navigate('/', { state: { scrollTo: target } })
  }

  return (
    <footer id="contact" className="footer-wave text-white" style={{ paddingTop: '12px', paddingBottom: '24px' }}>
      <div className="max-w-7xl mx-auto px-4 lg:px-6">

        {/* ── Newsletter bar — compact single row ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl px-5 py-4 mb-6 sm:mb-10"
          style={{ background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ background:'rgba(41,182,246,0.2)', border:'1px solid rgba(41,182,246,0.25)' }}>
              <Mail size={14} style={{ color:'#54C5F8' }} />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">Monthly market insights</p>
              <p className="text-xs" style={{ color:'rgba(255,255,255,0.5)' }}>No spam, ever.</p>
            </div>
          </div>

          {subscribed ? (
            <div className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full"
              style={{ background:'rgba(34,197,94,0.18)', border:'1px solid rgba(34,197,94,0.3)', color:'#86EFAC' }}>
              <ShieldCheck size={13} /> Subscribed!
            </div>
          ) : (
            <form className="flex gap-2 w-full sm:w-auto"
              onSubmit={e => { e.preventDefault(); if (email.trim()) setSubscribed(true) }}>
              <input
                type="email" required placeholder="your@email.com"
                value={email} onChange={e => setEmail(e.target.value)}
                className="flex-1 sm:w-52 px-4 py-2.5 text-sm rounded-full outline-none"
                style={{ background:'rgba(255,255,255,0.1)', border:'1px solid rgba(255,255,255,0.2)', color:'#fff' }}
                onFocus={e => e.target.style.borderColor='rgba(41,182,246,0.55)'}
                onBlur={e  => e.target.style.borderColor='rgba(255,255,255,0.2)'} />
              <button type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-full transition-all hover:-translate-y-px btn-shine shrink-0"
                style={{ background:'linear-gradient(145deg,#29B6F6,#54C5F8)', color:'#0D1B2A', boxShadow:'0 4px 14px -4px rgba(41,182,246,0.5)', whiteSpace:'nowrap' }}>
                Subscribe <ArrowRight size={12} />
              </button>
            </form>
          )}
        </div>

        {/* ── Main grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-12 gap-6 sm:gap-8 mb-6 sm:mb-8">

          {/* Brand column */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-4">
            <Link to="/" className="footer-brand group flex items-center gap-3 mb-4">
              <span className="footer-logo-wrap" style={{ width:52, height:52, borderRadius:16 }}>
                <Logo size={46} />
              </span>
              <span className="font-display font-bold text-xl tracking-tight">
                Ethio<span style={{ color:'#54C5F8' }}>Delala</span>
              </span>
            </Link>

            <p className="text-sm leading-relaxed mb-4 max-w-xs"
              style={{ color:'rgba(255,255,255,0.55)' }}>
              Ethiopia's most-trusted real estate platform. Find, rent, or buy verified properties with confidence.
            </p>

            {/* Socials */}
            <div className="flex items-center gap-2 mb-4">
              {SOCIALS.map(({ icon: Icon, href, label }) => (
                <a key={label} href={href} aria-label={label}
                  className="flex items-center justify-center rounded-xl transition-all duration-200 hover:-translate-y-px"
                  style={{ width:34, height:34, background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.65)' }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(41,182,246,0.25)'; e.currentTarget.style.color='#54C5F8'; e.currentTarget.style.borderColor='rgba(41,182,246,0.35)' }}
                  onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.08)'; e.currentTarget.style.color='rgba(255,255,255,0.65)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.1)' }}>
                  <Icon size={14} />
                </a>
              ))}
            </div>

            {/* Address */}
            <div className="flex items-start gap-2 text-xs" style={{ color:'rgba(255,255,255,0.4)' }}>
              <MapPin size={12} style={{ color:'#54C5F8', flexShrink:0, marginTop:1 }} />
              Bole Road, Friendship Building, Addis Ababa
            </div>
          </div>

          {/* Nav link columns */}
          {NAV_SECTIONS.map(section => (
            <div key={section.title} className="lg:col-span-2">
              <h4 className="font-bold text-white mb-3 text-sm">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map(l => (
                  <li key={l.label}>
                    {l.href.startsWith('/') ? (
                      <Link to={l.href}
                        className="text-xs transition-colors duration-150"
                        style={{ color:'rgba(255,255,255,0.52)' }}
                        onMouseEnter={e => e.currentTarget.style.color='#54C5F8'}
                        onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.52)'}>
                        {l.label}
                      </Link>
                    ) : (
                      <button type="button" onClick={() => handleAnchorNav(l.href)}
                        className="text-xs transition-colors duration-150 text-left"
                        style={{ color:'rgba(255,255,255,0.52)', background:'transparent', border:'none', padding:0, cursor:'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.color='#54C5F8'}
                        onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.52)'}>
                        {l.label}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact column */}
          <div className="lg:col-span-2 col-span-2 sm:col-span-1">
            <h4 className="font-bold text-white mb-3 text-sm">Contact</h4>
            <ul className="space-y-2 mb-4">
              {[
                { icon: Phone,         val: '+251 11 123 4567' },
                { icon: Mail,          val: 'info@ethiodelala.com' },
                { icon: MessageCircle, val: 'WhatsApp' },
                { icon: Clock,         val: 'Mon–Sat 8–18' },
              ].map(({ icon: Icon, val }) => (
                <li key={val} className="flex items-center gap-2 text-xs" style={{ color:'rgba(255,255,255,0.52)' }}>
                  <Icon size={12} style={{ color:'#54C5F8', flexShrink:0 }} />
                  {val}
                </li>
              ))}
            </ul>

            {/* App badges — compact */}
            <div className="flex flex-col gap-1.5">
              {[[Apple,'App Store'],[Smartphone,'Google Play']].map(([Icon, label]) => (
                <a key={label} href="#"
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[10px] transition-all duration-200"
                  style={{ background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.7)' }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.12)'}
                  onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.06)'}>
                  <Icon size={14} />
                  <div>
                    <div style={{ fontSize:7, color:'rgba(255,255,255,0.4)', lineHeight:1 }}>GET IT ON</div>
                    <div className="font-bold leading-tight">{label}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="pt-5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
          style={{ borderColor:'rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.36)' }}>
          <p>© 2026 EthioDelala · Powered by Ethio Telecom</p>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            {['Privacy','Terms','Cookies'].map(l => (
              <a key={l} href="#"
                className="transition-colors duration-150"
                style={{ color:'rgba(255,255,255,0.36)' }}
                onMouseEnter={e => e.currentTarget.style.color='#54C5F8'}
                onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.36)'}>
                {l}
              </a>
            ))}
            <div className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold"
              style={{ background:'rgba(255,255,255,0.06)', color:'rgba(255,255,255,0.45)', border:'1px solid rgba(255,255,255,0.08)' }}>
              EN <span style={{ opacity:0.3 }}>/</span> AM <span style={{ opacity:0.3 }}>/</span> OR
            </div>
          </div>
        </div>

      </div>
    </footer>
  )
}
