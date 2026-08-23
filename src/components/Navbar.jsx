import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Search, Plus, ArrowRight, Menu, Globe,
  ChevronDown, X, LogOut, User, MessageCircle,
  Home, Building2, Sparkles, Info, Mail, BriefcaseBusiness,
  LifeBuoy, PhoneCall, Heart, Settings, Bell
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import Logo from './Logo.jsx'

export default function Navbar() {
  const [scrolled,   setScrolled]   = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [langOpen,   setLangOpen]   = useState(false)
  const [userOpen,   setUserOpen]   = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQ,    setSearchQ]    = useState('')
  const searchInputRef = useRef(null)
  const langRef  = useRef(null)
  const userRef  = useRef(null)
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuth()
  const { language, setLanguage, messages } = useLanguage()
  const navLinks = [
    { label: messages.nav.home, href: '/', isRoute: true, icon: Home },
    { label: messages.nav.properties, href: '/properties', isRoute: true, icon: Building2 },
    { label: messages.nav.how, href: '#how-it-works', isRoute: false, icon: Sparkles },
    { label: messages.nav.about, href: '#why-ethiodelala', isRoute: false, icon: Info },
    { label: messages.nav.contact, href: '#contact', isRoute: false, icon: Mail },
  ]

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30)
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])

  useEffect(() => {
    const fn = (e) => {
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false)
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false)
    }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 50)
  }, [searchOpen])

  useEffect(() => {
    if (!mobileOpen) { document.body.style.overflow = ''; return }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') setMobileOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [mobileOpen])

  const closeAllMenus = () => {
    setMobileOpen(false); setLangOpen(false)
    setUserOpen(false); setSearchOpen(false)
  }

  const handleAnchorNav = (href) => {
    const target = href.startsWith('#') ? href : `#${href.replace(/^#/, '')}`
    if (window.location.pathname === '/') {
      const el = document.querySelector(target)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      navigate('/', { state: { scrollTo: target } })
    }
  }

  const closeSearch = () => { setSearchOpen(false); setSearchQ('') }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (!searchQ.trim()) return
    closeSearch()
    navigate(`/properties?q=${encodeURIComponent(searchQ.trim())}`)
  }

  const handleLogout = () => { logout(); setUserOpen(false); navigate('/') }

  const avatarSrc = user?.avatarUrl || user?.avatar_url || localStorage.getItem('ethiodelala_avatar')

  /* ── Mobile drawer inline style constants ── */
  const DRAWER_BG = '#ffffff'
  const TINT      = '#E3F2FD'
  const PRIMARY   = '#01579B'
  const INK       = '#0D1B2A'
  const MUTED     = '#546E7A'
  const BORDER    = '#e5e7eb'
  const navItemBase = {
    display:'flex', alignItems:'center', gap:14,
    padding:'12px 14px', borderRadius:12,
    fontSize:15, fontWeight:500, color:INK,
    backgroundColor:'transparent', textDecoration:'none',
    border:'none', cursor:'pointer', width:'100%', textAlign:'left',
    transition:'background-color 0.15s',
  }
  const iconBox = {
    width:34, height:34, borderRadius:8, backgroundColor:TINT,
    display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
  }

  return (
    <>
      {/* ── Announcement bar ── */}
      <div style={{ background:'#0D1B2A', borderBottom:'1px solid rgba(255,255,255,0.06)', position:'relative', zIndex:80, overflow:'visible' }}>
        <div className="max-w-7xl mx-auto flex h-9 items-center justify-between px-4 sm:px-6 lg:px-8" style={{ position:'relative', zIndex:80, overflow:'visible' }}>
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{ background:'rgba(255,255,255,0.06)', color:'rgba(255,255,255,0.75)' }}>
              <span className="pulse-dot" style={{ width:6, height:6 }} />
              <span>{messages.nav.allSystems}</span>
            </span>
            <span className="hidden text-white/30 md:inline">·</span>
            <span className="hidden items-center gap-1.5 md:inline-flex text-xs"
              style={{ color:'rgba(255,255,255,0.65)' }}>
              <PhoneCall size={12} style={{ color:'#29B6F6' }} />
              +251 11 123 4567
            </span>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <a href="#help"
              className="hidden items-center gap-1.5 sm:inline-flex text-xs transition-colors"
              style={{ color:'rgba(255,255,255,0.6)' }}
              onMouseEnter={e => e.currentTarget.style.color='#fff'}
              onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.6)'}>
              <LifeBuoy size={12} /> {messages.nav.helpCenter}
            </a>
            <a href="#agents"
              className="hidden items-center gap-1.5 sm:inline-flex text-xs transition-colors"
              style={{ color:'rgba(255,255,255,0.6)' }}
              onMouseEnter={e => e.currentTarget.style.color='#fff'}
              onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.6)'}>
              <BriefcaseBusiness size={12} /> {messages.nav.forAgents}
            </a>

            {/* Language picker */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(o => !o)}
                className="flex items-center gap-1.5 rounded-full px-2 py-1 text-xs transition-all"
                style={{ color:'rgba(255,255,255,0.75)',
                  background: langOpen ? 'rgba(255,255,255,0.08)' : 'transparent' }}
                onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
                onMouseLeave={e => { if (!langOpen) e.currentTarget.style.background='transparent' }}
                aria-label="Select language" aria-expanded={langOpen}>
                <Globe size={13} />
                <span className="font-semibold">{language}</span>
                <ChevronDown size={11} style={{ transition:'transform 0.2s', transform: langOpen ? 'rotate(180deg)' : 'none' }} />
              </button>
              <div className={`lang-menu absolute right-0 top-full mt-2 ${langOpen ? 'open' : ''}`}
                style={{ background:'#fff', borderRadius:12, border:'1px solid #D6E8F7',
                  boxShadow:'0 8px 32px -8px rgba(1,87,155,0.18)', minWidth:160, overflow:'hidden', position:'absolute', zIndex:120 }}>
                {[['EN','🇬🇧','English'],['AM','🇪🇹','አማርኛ'],['OR','🇪🇹','Afan Oromo']].map(([code, flag, label]) => (
                  <button key={code}
                    onClick={() => { setLanguage(code); setLangOpen(false) }}
                    className="w-full text-left px-4 py-2.5 flex items-center gap-2 text-sm transition-colors"
                    style={{ color:'#0D1B2A' }}
                    onMouseEnter={e => e.currentTarget.style.background='#E3F2FD'}
                    onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                    <span className="text-base">{flag}</span>
                    <span className="font-medium">{label}</span>
                    {language === code && <span style={{ marginLeft:'auto', color:'#01579B', fontSize:10, fontWeight:700 }}>✓</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Sticky header ── */}
      <header
        id="site-header"
        className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? 'header-shrunk' : ''}`}
        style={{
          borderBottom: scrolled ? 'none' : '1px solid rgba(214,232,247,0.7)',
          background: scrolled ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.97)',
          backdropFilter: scrolled ? 'blur(20px) saturate(180%)' : 'blur(8px)',
          position: 'relative',
          zIndex: 60,
        }}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
          style={{ height: scrolled ? 56 : 68, transition:'height 0.3s cubic-bezier(0.23,1,0.32,1)' }}>

          {/* Brand */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5 group" aria-label="EthioDelala home">
            <div className="flex items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
              style={{ width:38, height:38, background:'#E3F2FD', padding:6,
                boxShadow:'0 2px 8px -2px rgba(1,87,155,0.2)' }}>
              <Logo size={36} />
            </div>
            <div className="leading-tight">
              <div className="font-display text-base font-bold tracking-tight" style={{ color:'#0D1B2A', letterSpacing:'-0.02em' }}>
                Ethio<span style={{ color:'#01579B' }}>Delala</span>
              </div>
              <div className="hidden text-[9px] font-medium sm:block" style={{ color:'#78909C', marginTop:-1 }}>
                Powered by Ethio Telecom
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-0.5 lg:flex">
            {navLinks.map(({ label, href, isRoute, icon: Icon }) =>
              isRoute ? (
                <NavLink key={label} to={href} end={href === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? 'font-semibold'
                        : 'hover:bg-ethio-tint hover:text-ethio-primary'
                    }`}
                  style={({ isActive }) => isActive ? {
                    color:'#01579B', background:'#E3F2FD',
                    boxShadow:'0 2px 8px -4px rgba(1,87,155,0.25)',
                    fontWeight:600,
                  } : { color:'#546E7A' }}>
                  <Icon size={14} strokeWidth={2} />
                  {label}
                </NavLink>
              ) : (
                <button key={label} onClick={() => handleAnchorNav(href)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150 hover:bg-ethio-tint hover:text-ethio-primary"
                  style={{ color:'#546E7A' }}>
                  <Icon size={14} strokeWidth={2} />
                  {label}
                </button>
              )
            )}
          </nav>

          {/* Right CTAs */}
          <div className="flex items-center gap-1.5">
            {/* Search */}
            {searchOpen ? (
              <form onSubmit={handleSearchSubmit} className="hidden items-center gap-2 md:flex">
                <div style={{ position:'relative' }}>
                  <Search size={14} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#78909C', pointerEvents:'none' }} />
                  <input ref={searchInputRef} value={searchQ} onChange={e => setSearchQ(e.target.value)}
                   placeholder={isAuthenticated ? messages.search.placeholderPeople : messages.search.placeholder}
                    style={{
                      width:220, paddingLeft:36, paddingRight:14, paddingTop:9, paddingBottom:9,
                      border:'1.5px solid #B3D9F5', borderRadius:24, fontSize:13,
                      color:'#0D1B2A', outline:'none', background:'#fff',
                      boxShadow:'0 0 0 3px rgba(41,182,246,0.1)',
                      transition:'box-shadow 0.2s',
                    }}
                    aria-label="Search" />
                </div>
                <button type="submit"
                  style={{ width:36, height:36, borderRadius:12, border:'none', background:'#01579B', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0 }}
                  aria-label="Submit search"><Search size={14} /></button>
                <button type="button" onClick={closeSearch}
                  style={{ width:36, height:36, borderRadius:12, border:'1px solid #D6E8F7', background:'#fff', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0, color:'#546E7A' }}
                  aria-label="Close search"><X size={14} /></button>
              </form>
            ) : (
              <button onClick={() => setSearchOpen(true)}
                className="hidden md:flex items-center justify-center rounded-xl transition-all duration-150 hover:bg-ethio-tint hover:text-ethio-primary"
                style={{ width:36, height:36, color:'#546E7A' }}
                aria-label="Search"><Search size={16} /></button>
            )}

            {/* Notifications (authenticated) */}
            {isAuthenticated && (
              <Link to="/conversations"
                className="relative hidden md:flex items-center justify-center rounded-xl transition-all duration-150 hover:bg-ethio-tint hover:text-ethio-primary"
                style={{ width:36, height:36, color:'#546E7A' }}
                aria-label="My chats">
                <MessageCircle size={16} />
              </Link>
            )}

            {/* List property CTA */}
            {isAuthenticated ? (
              <Link to="/list-property"
                className="hidden md:inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-px btn-shine"
                style={{
                  padding:'8px 16px', borderRadius:24,
                  background:'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)',
                  boxShadow:'0 2px 8px -2px rgba(1,87,155,0.35), inset 0 1px 0 rgba(255,255,255,0.15)',
                }}>
                <Plus size={15} strokeWidth={2.5} /> {messages.nav.listProperties}
              </Link>
            ) : (
              <Link to="/login" state={{ intent:'add-property' }}
                className="hidden md:inline-flex items-center gap-1.5 text-sm font-semibold transition-all duration-200 hover:bg-ethio-tint hover:-translate-y-px"
                style={{
                  padding:'8px 16px', borderRadius:24,
                  border:'1.5px solid rgba(1,87,155,0.2)',
                  color:'#01579B', background:'#ffffff',
                  boxShadow:'0 1px 4px rgba(1,87,155,0.08)',
                }}>
                <Plus size={15} strokeWidth={2.5} /> {messages.nav.listProperties}
              </Link>
            )}

            {/* User menu or Sign In */}
            {isAuthenticated ? (
              <div className="relative" ref={userRef}>
                <button onClick={() => setUserOpen(o => !o)}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 transition-all duration-150 hover:bg-ethio-tint"
                  aria-label="User menu" aria-expanded={userOpen}>
                  {/* Avatar */}
                  <div style={{
                    width:30, height:30, borderRadius:'50%', overflow:'hidden',
                    background:'linear-gradient(135deg, #01579B 0%, #29B6F6 100%)',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    color:'#fff', fontSize:12, fontWeight:700, flexShrink:0,
                    boxShadow:'0 2px 6px -1px rgba(1,87,155,0.3)',
                  }}>
                    {avatarSrc
                      ? <img src={avatarSrc} alt="avatar" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                      : (user?.name?.[0]?.toUpperCase() ?? 'U')}
                  </div>
                  <span className="hidden max-w-[96px] truncate text-sm font-semibold sm:inline" style={{ color:'#0D1B2A' }}>{user?.name}</span>
                  <ChevronDown size={13} style={{ color:'#78909C', transition:'transform 0.2s', transform: userOpen ? 'rotate(180deg)' : 'none' }} />
                </button>

                {/* Dropdown */}
                {userOpen && (
                  <div style={{
                    position:'absolute', right:0, top:'calc(100% + 8px)',
                    background:'#fff', borderRadius:16, minWidth:220, zIndex:100,
                    border:'1px solid #D6E8F7',
                    boxShadow:'0 8px 32px -8px rgba(1,87,155,0.2), 0 2px 8px -2px rgba(1,87,155,0.08)',
                    overflow:'hidden',
                    animation:'scaleIn 0.18s cubic-bezier(0.34,1.56,0.64,1) both',
                    transformOrigin:'top right',
                  }}>
                    {/* User header */}
                    <div style={{ padding:'14px 16px', borderBottom:'1px solid #E3F2FD', background:'linear-gradient(135deg, #F0F8FF 0%, #fff 100%)' }}>
                      <div className="flex items-center gap-3">
                        <div style={{ width:38, height:38, borderRadius:'50%', overflow:'hidden', background:'linear-gradient(135deg, #01579B 0%, #29B6F6 100%)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:14, fontWeight:700, flexShrink:0 }}>
                          {avatarSrc
                            ? <img src={avatarSrc} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                            : (user?.name?.[0]?.toUpperCase() ?? 'U')}
                        </div>
                        <div style={{ minWidth:0 }}>
                          <div style={{ fontSize:14, fontWeight:700, color:'#0D1B2A', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.name}</div>
                          <div style={{ fontSize:11, color:'#78909C', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.phone || user?.phone_number}</div>
                        </div>
                      </div>
                    </div>

                    {/* Menu items */}
                    {[
                      { to:'/profile',       Icon:User,          label:messages.nav.myProfile },
                      { to:'/conversations', Icon:MessageCircle, label:messages.nav.myChats },
                      { to:'/add-property',  Icon:Plus,          label:messages.nav.listProperties },
                    ].map(({ to, Icon, label }) => (
                      <Link key={to} to={to} onClick={() => setUserOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors"
                        style={{ color:'#0D1B2A', textDecoration:'none' }}
                        onMouseEnter={e => e.currentTarget.style.background='#E3F2FD'}
                        onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                        <Icon size={14} style={{ color:'#01579B', flexShrink:0 }} />
                        <span className="font-medium">{label}</span>
                      </Link>
                    ))}

                    <div style={{ borderTop:'1px solid #E3F2FD' }}>
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors"
                        style={{ color:'#DC2626', background:'none', border:'none', cursor:'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background='#FEF2F2'}
                        onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                        <LogOut size={14} style={{ flexShrink:0 }} />
                        <span className="font-medium">{messages.nav.logOut}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-px btn-shine"
                style={{
                  padding:'8px 18px', borderRadius:24,
                  background:'linear-gradient(145deg, #0d6da5 0%, #013d6e 100%)',
                  boxShadow:'0 2px 8px -2px rgba(1,87,155,0.35), inset 0 1px 0 rgba(255,255,255,0.15)',
                }}>
                {messages.nav.signIn} <ArrowRight size={14} />
              </Link>
            )}

            {/* Hamburger */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex items-center justify-center rounded-xl transition-all hover:bg-ethio-tint"
              style={{ width:38, height:38, color:'#0D1B2A', border:'none', background:'transparent', cursor:'pointer' }}
              aria-label="Open menu">
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Mobile drawer (portal) ── */}
      {mobileOpen && createPortal(
        <div style={{ position:'fixed', inset:0, zIndex:9999, display:'flex', justifyContent:'flex-end' }}>
          {/* Backdrop */}
          <div onClick={() => setMobileOpen(false)}
            style={{ position:'absolute', inset:0, backgroundColor:'rgba(13,27,42,0.55)',
              backdropFilter:'blur(2px)', WebkitBackdropFilter:'blur(2px)' }} />

          {/* Panel */}
          <div style={{
            position:'relative', width:'min(300px, 88vw)', height:'100%',
            backgroundColor:DRAWER_BG, display:'flex', flexDirection:'column',
            boxShadow:'-8px 0 40px rgba(0,0,0,0.18)',
            backdropFilter:'none', WebkitBackdropFilter:'none',
            animation:'drawerSlideIn 0.28s cubic-bezier(0.23,1,0.32,1) both',
          }}>
            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:`1px solid ${BORDER}`, backgroundColor:DRAWER_BG, flexShrink:0 }}>
              <Link to="/" onClick={closeAllMenus} style={{ display:'flex', alignItems:'center', gap:8, textDecoration:'none' }}>
                <Logo size={28} />
                <span style={{ fontWeight:700, fontSize:16, color:INK }}>
                  Ethio<span style={{ color:PRIMARY }}>Delala</span>
                </span>
              </Link>
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu"
                style={{ width:34, height:34, borderRadius:8, border:'none', background:'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', color:MUTED }}>
                <X size={20} />
              </button>
            </div>

            {/* User strip */}
            {isAuthenticated && (
              <div style={{ margin:'14px 14px 0', padding:'12px 14px', backgroundColor:TINT, borderRadius:12, display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
                <div style={{ width:40, height:40, borderRadius:'50%', background:'linear-gradient(135deg, #01579B 0%, #29B6F6 100%)', color:'#fff', fontWeight:700, fontSize:15, display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', flexShrink:0 }}>
                  {avatarSrc
                    ? <img src={avatarSrc} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                    : (user?.name?.[0]?.toUpperCase() ?? 'U')}
                </div>
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:600, color:INK, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.name}</div>
                  <div style={{ fontSize:12, color:MUTED, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.phone || user?.phone_number}</div>
                </div>
              </div>
            )}

            {/* Navigation section */}
            <div style={{ padding:'18px 20px 6px', backgroundColor:DRAWER_BG, flexShrink:0 }}>
              <span style={{ fontSize:10, fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', color:MUTED }}>Navigation</span>
            </div>
            <nav style={{ padding:'0 10px', backgroundColor:DRAWER_BG, flexShrink:0 }}>
              {navLinks.map(({ label, href, isRoute, icon: Icon }) =>
                isRoute ? (
                  <Link key={label} to={href} onClick={closeAllMenus} style={{ ...navItemBase }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor=TINT}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <span style={iconBox}><Icon size={16} color={PRIMARY} /></span>
                    {label}
                  </Link>
                ) : (
                  <button key={label} onClick={() => { closeAllMenus(); handleAnchorNav(href) }}
                    style={{ ...navItemBase }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor=TINT}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <span style={iconBox}><Icon size={16} color={PRIMARY} /></span>
                    {label}
                  </button>
                )
              )}
            </nav>

            {/* Account section */}
            {isAuthenticated && (
              <>
                <div style={{ padding:'18px 20px 6px', backgroundColor:DRAWER_BG, flexShrink:0 }}>
                  <span style={{ fontSize:10, fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', color:MUTED }}>Account</span>
                </div>
                <nav style={{ padding:'0 10px', backgroundColor:DRAWER_BG, flexShrink:0 }}>
                  {[
                    { to:'/profile',       Icon:User,          label:messages.nav.myProfile },
                    { to:'/conversations', Icon:MessageCircle, label:messages.nav.myChats },
                  ].map(({ to, Icon, label }) => (
                    <Link key={to} to={to} onClick={closeAllMenus} style={{ ...navItemBase }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor=TINT}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                      <span style={iconBox}><Icon size={16} color={PRIMARY} /></span>
                      {label}
                    </Link>
                  ))}
                </nav>
              </>
            )}

            {/* Spacer */}
            <div style={{ flex:1, backgroundColor:DRAWER_BG }} />

            {/* Bottom CTAs */}
            <div style={{ padding:'14px 14px 28px', borderTop:`1px solid ${BORDER}`, display:'flex', flexDirection:'column', gap:10, flexShrink:0, backgroundColor:DRAWER_BG }}>
              {isAuthenticated ? (
                <>
                  <Link to="/list-property" onClick={closeAllMenus}
                    style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'13px', borderRadius:12, textDecoration:'none', fontSize:15, fontWeight:700, color:'#ffffff', background:'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)', boxShadow:'0 4px 12px -4px rgba(1,87,155,0.45)' }}>
                    <Plus size={16} /> List Property
                  </Link>
                  <button onClick={() => { handleLogout(); closeAllMenus() }}
                    style={{ padding:'13px', borderRadius:12, border:'1.5px solid #fca5a5', fontSize:15, fontWeight:600, color:'#ef4444', background:DRAWER_BG, cursor:'pointer' }}>
                    {messages.nav.logOut}
                  </button>
                </>
              ) : (
                <Link to="/login" state={{ intent:'add-property' }} onClick={closeAllMenus}
                  style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'13px', borderRadius:12, textDecoration:'none', fontSize:15, fontWeight:700, color:'#ffffff', background:'linear-gradient(145deg, #0d6da5 0%, #01579B 100%)', boxShadow:'0 4px 12px -4px rgba(1,87,155,0.45)' }}>
                  <Plus size={16} /> {messages.nav.listProperties}
                </Link>
              )}
            </div>
          </div>

          <style>{`
            @keyframes drawerSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
            @keyframes scaleIn { from { opacity:0; transform: scale(0.94) translateY(-6px); } to { opacity:1; transform: scale(1) translateY(0); } }
          `}</style>
        </div>,
        document.body
      )}
    </>
  )
}
