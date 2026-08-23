import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mail, MapPin, Phone, MessageCircle, Clock,
  Facebook, Instagram, Twitter, Linkedin, Youtube,
  Apple, Smartphone, ArrowRight, ShieldCheck, Building2,
  Home, HelpCircle, FileText, Star,
} from 'lucide-react'
import Logo from './Logo.jsx'

const NAV_SECTIONS = [
  {
    title: 'Explore',
    links: [
      { label: 'All Properties',  href: '/properties' },
      { label: 'For Rent',        href: '/properties?listing=rent' },
      { label: 'For Sale',        href: '/properties?listing=sale' },
      { label: 'Verified Agents', href: '#agents' },
      { label: 'How It Works',    href: '#how-it-works' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us',   href: '#why-ethiodelala' },
      { label: 'Careers',    href: '#' },
      { label: 'Blog',       href: '#' },
      { label: 'Press',      href: '#' },
      { label: 'Contact',    href: '#contact' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help Center',  href: '#help' },
      { label: 'Trust & Safety', href: '#' },
      { label: 'Terms of Use', href: '#' },
      { label: 'Privacy Policy', href: '#' },
      { label: 'FAQs',         href: '#' },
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

const TRUST_BADGES = [
  { icon: ShieldCheck, label: '100% Verified',    sub: 'All listings checked'   },
  { icon: Star,        label: '4.9 Star Rating',  sub: 'From 2,400+ users'      },
  { icon: Building2,   label: '12,000+ Listings', sub: 'Across 11 sub-cities'   },
]

export default function Footer() {
  const [email,      setEmail]      = useState('')
  const [subscribed, setSubscribed] = useState(false)

  return (
    <footer id="contact" className="footer-wave pt-16 pb-6 text-white">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">

        {/* ── Trust badges strip ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12 reveal">
          {TRUST_BADGES.map(({ icon: Icon, label, sub }) => (
            <div key={label}
              className="flex items-center gap-3 rounded-2xl p-4"
              style={{ background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.1)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background:'rgba(41,182,246,0.18)', border:'1px solid rgba(41,182,246,0.25)' }}>
                <Icon size={18} style={{ color:'#54C5F8' }} />
              </div>
              <div>
                <div className="text-sm font-bold text-white">{label}</div>
                <div className="text-[11px]" style={{ color:'rgba(255,255,255,0.55)' }}>{sub}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Newsletter ── */}
        <div className="footer-newsletter rounded-3xl p-6 lg:p-8 mb-14 reveal"
          style={{ background:'rgba(255,255,255,0.07)', backdropFilter:'blur(12px)', border:'1px solid rgba(255,255,255,0.12)' }}>
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-2"
                style={{ background:'rgba(41,182,246,0.18)', color:'#54C5F8', border:'1px solid rgba(41,182,246,0.25)' }}>
                <Mail size={11} /> NEWSLETTER
              </div>
              <h3 className="font-display font-bold text-xl text-white mb-1">
                Monthly market insights — straight to your inbox
              </h3>
              <p className="text-sm" style={{ color:'rgba(255,255,255,0.55)' }}>
                Rent index, neighbourhood guides, diaspora tips. No spam, ever.
              </p>
            </div>
            <form className="flex w-full lg:w-auto gap-2"
              onSubmit={e => { e.preventDefault(); if (email.trim()) setSubscribed(true) }}>
              {subscribed ? (
                <div className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
                  style={{ background:'rgba(34,197,94,0.18)', border:'1px solid rgba(34,197,94,0.3)', color:'#86EFAC' }}>
                  <ShieldCheck size={15} /> Subscribed — thank you!
                </div>
              ) : (
                <>
                  <input type="email" required placeholder="your@email.com"
                    value={email} onChange={e => setEmail(e.target.value)}
                    className="flex-1 lg:w-64 px-4 py-3 text-sm rounded-xl outline-none transition-all"
                    style={{
                      background:'rgba(255,255,255,0.09)',
                      border:'1px solid rgba(255,255,255,0.18)',
                      color:'#ffffff',
                    }}
                    onFocus={e => e.target.style.borderColor='rgba(41,182,246,0.5)'}
                    onBlur={e  => e.target.style.borderColor='rgba(255,255,255,0.18)'} />
                  <button type="submit"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all hover:-translate-y-px btn-shine"
                    style={{
                      background:'linear-gradient(145deg, #29B6F6, #54C5F8)',
                      color:'#0D1B2A',
                      boxShadow:'0 4px 14px -4px rgba(41,182,246,0.55)',
                      whiteSpace:'nowrap',
                    }}>
                    Subscribe <ArrowRight size={14} />
                  </button>
                </>
              )}
            </form>
          </div>
        </div>

        {/* ── Main grid ── */}
        <div className="grid lg:grid-cols-12 gap-10 mb-12">

          {/* Brand column */}
          <div className="lg:col-span-4">
            <Link to="/" className="footer-brand group flex items-center gap-3 mb-5">
              <span className="footer-logo-wrap">
                <Logo size={58} />
              </span>
              <span className="font-display font-bold text-2xl tracking-tight">
                Ethio<span style={{ color:'#54C5F8' }}>Delala</span>
              </span>
            </Link>

            <p className="text-sm leading-relaxed mb-5 max-w-xs"
              style={{ color:'rgba(255,255,255,0.58)' }}>
              Ethiopia's most-trusted digital broker. Find, rent, or buy verified properties — with sellers you can actually trust.
            </p>

            {/* Socials */}
            <div className="flex items-center gap-2 mb-6">
              {SOCIALS.map(({ icon: Icon, href, label }) => (
                <a key={label} href={href} aria-label={label}
                  className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 hover:-translate-y-px"
                  style={{ background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.65)' }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(41,182,246,0.25)'; e.currentTarget.style.color='#54C5F8'; e.currentTarget.style.borderColor='rgba(41,182,246,0.35)' }}
                  onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.08)'; e.currentTarget.style.color='rgba(255,255,255,0.65)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.1)' }}>
                  <Icon size={15} />
                </a>
              ))}
            </div>

            {/* Address */}
            <div className="flex items-start gap-2 text-xs" style={{ color:'rgba(255,255,255,0.45)' }}>
              <MapPin size={13} style={{ color:'#54C5F8', flexShrink:0, marginTop:1 }} />
              Bole Road, Friendship Building, Addis Ababa
            </div>
          </div>

          {/* Nav link columns */}
          {NAV_SECTIONS.map(section => (
            <div key={section.title} className="lg:col-span-2">
              <h4 className="font-display font-bold text-white mb-4 text-sm">{section.title}</h4>
              <ul className="space-y-2.5">
                {section.links.map(l => (
                  <li key={l.label}>
                    <a href={l.href}
                      className="text-sm transition-colors duration-150"
                      style={{ color:'rgba(255,255,255,0.55)' }}
                      onMouseEnter={e => e.currentTarget.style.color='#54C5F8'}
                      onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.55)'}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact column */}
          <div className="lg:col-span-2">
            <h4 className="font-display font-bold text-white mb-4 text-sm">Contact</h4>
            <ul className="space-y-2.5 text-sm mb-5">
              {[
                { icon: Phone,         val: '+251 11 123 4567' },
                { icon: Mail,          val: 'info@ethiodelala.com' },
                { icon: MessageCircle, val: 'WhatsApp' },
                { icon: Clock,         val: 'Mon–Sat 8–18' },
              ].map(({ icon: Icon, val }) => (
                <li key={val} className="flex items-center gap-2" style={{ color:'rgba(255,255,255,0.55)' }}>
                  <Icon size={13} style={{ color:'#54C5F8', flexShrink:0 }} />
                  {val}
                </li>
              ))}
            </ul>

            {/* App store badges */}
            <div className="flex flex-col gap-2">
              {[[Apple,'App Store'],[Smartphone,'Google Play']].map(([Icon, label]) => (
                <a key={label} href="#"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] transition-all duration-200"
                  style={{ background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.75)' }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,0.12)' }}
                  onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.07)' }}>
                  <Icon size={16} />
                  <div>
                    <div style={{ fontSize:8, color:'rgba(255,255,255,0.45)', lineHeight:1 }}>GET IT ON</div>
                    <div className="font-bold leading-tight">{label}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="pt-6 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-xs"
          style={{ borderColor:'rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.38)' }}>
          <div>
            © 2026 EthioDelala. All rights reserved.
            {' · '}
            <span>Powered by Ethio Telecom</span>
          </div>
          <div className="flex items-center gap-4">
            {['Privacy','Terms','Cookies'].map(l => (
              <a key={l} href="#"
                className="transition-colors duration-150"
                style={{ color:'rgba(255,255,255,0.38)' }}
                onMouseEnter={e => e.currentTarget.style.color='#54C5F8'}
                onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.38)'}>
                {l}
              </a>
            ))}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold"
              style={{ background:'rgba(255,255,255,0.06)', color:'rgba(255,255,255,0.5)', border:'1px solid rgba(255,255,255,0.08)' }}>
              <span>EN</span>
              <span style={{ color:'rgba(255,255,255,0.2)' }}>/</span>
              <span>አማ</span>
              <span style={{ color:'rgba(255,255,255,0.2)' }}>/</span>
              <span>OR</span>
            </div>
          </div>
        </div>

      </div>
    </footer>
  )
}
