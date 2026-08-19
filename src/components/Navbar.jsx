import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Search, Plus, ArrowRight, Menu, Globe,
  ChevronDown, X, LogOut, User, MessageCircle,
  Home, Building2, Sparkles, Info, Mail, BriefcaseBusiness,
  LifeBuoy, PhoneCall
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from './Logo.jsx'

const NAV_LINKS = [
  { label: 'Home',         href: '/',                isRoute: true,  icon: Home },
  { label: 'Properties',   href: '/properties',      isRoute: true,  icon: Building2 },
  { label: 'How It Works', href: '#how-it-works',    isRoute: false, icon: Sparkles },
  { label: 'About',        href: '#why-ethiodelala', isRoute: false, icon: Info },
  { label: 'Contact',      href: '#contact',         isRoute: false, icon: Mail },
]

export default function Navbar() {
  const [scrolled,   setScrolled]   = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [lang,       setLang]       = useState('EN')
  const [langOpen,   setLangOpen]   = useState(false)
  const [userOpen,   setUserOpen]   = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQ,    setSearchQ]    = useState('')
  const searchInputRef = useRef(null)
  const langRef  = useRef(null)
  const userRef  = useRef(null)
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuth()

  // Shrink on scroll
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30)
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])

  // Close dropdowns on outside click
  useEffect(() => {
    const fn = (e) => {
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false)
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false)
    }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  // Focus input when search opens
  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 50)
  }, [searchOpen])

  const handleAnchorNav = (href) => {
    // If already on home page, just scroll
    if (window.location.pathname === '/') {
      const el = document.querySelector(href)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      // Navigate home then scroll after arrival
      navigate('/', { state: { scrollTo: href } })
    }
  }
  const closeSearch = () => { setSearchOpen(false); setSearchQ('') }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (!searchQ.trim()) return
    closeSearch()
    // If signed in, search can also match user names; otherwise properties only
    navigate(`/properties?q=${encodeURIComponent(searchQ.trim())}`)
  }

  const handleLogout = () => {
    logout()
    setUserOpen(false)
    navigate('/')
  }

  return (
    <>
      <div className="bg-ethio-ink text-white/80 text-xs border-b border-white/5">
        <div className="max-w-7xl mx-auto flex h-9 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="flex items-center gap-2 rounded-full bg-white/5 px-2 py-1">
              <span className="pulse-dot" />
              <span className="font-medium text-white/80">All systems operational</span>
            </span>
            <span className="hidden text-white/35 md:inline">·</span>
            <span className="hidden items-center gap-1.5 md:inline-flex">
              <PhoneCall size={13} className="text-ethio-accent" />
              +251 11 123 4567
            </span>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <a href="#help" className="hidden items-center gap-1.5 sm:inline-flex text-white/70 hover:text-white">
              <LifeBuoy size={13} /> Help Center
            </a>
            <a href="#agents" className="hidden items-center gap-1.5 sm:inline-flex text-white/70 hover:text-white">
              <BriefcaseBusiness size={13} /> For Agents
            </a>

            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(o => !o)}
                className="flex items-center gap-1.5 rounded-full px-2 py-1 text-white/80 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                aria-label="Select language"
              >
                <Globe size={14} />
                <span className="font-medium">{lang}</span>
                <ChevronDown size={12} />
              </button>
              <div className={`lang-menu absolute right-0 top-full mt-2 bg-white text-ethio-ink rounded-xl shadow-soft-lg border border-ethio-border overflow-hidden min-w-[160px] z-50 ${langOpen ? 'open' : ''}`}>
                {[['EN','🇬🇧','English'],['AM','🇪🇹','አማርኛ'],['OR','🇪🇹','Afan Oromo']].map(([code, flag, label]) => (
                  <button key={code}
                    onClick={() => { setLang(code); setLangOpen(false) }}
                    className="w-full text-left px-4 py-2.5 hover:bg-ethio-tint flex items-center gap-2 text-sm"
                  >
                    <span className="text-base">{flag}</span> {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <header
        id="site-header"
        className={`sticky top-0 z-40 border-b border-ethio-border bg-white/95 backdrop-blur-md transition-all duration-300 ${scrolled ? 'header-shrunk' : ''}`}
      >
        <div
          id="header-inner"
          className={`mx-auto flex max-w-7xl items-center justify-between px-4 transition-all duration-300 sm:px-6 lg:px-8 ${scrolled ? 'h-14 lg:h-16' : 'h-16 lg:h-20'}`}
        >
          <Link to="/" className="flex shrink-0 items-center gap-2.5 group" aria-label="EthioDelala home">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ethio-tint p-1.5 shadow-soft transition-transform group-hover:scale-105">
              <Logo size={40} />
            </div>
            <div className="leading-tight">
              <div className="font-display text-lg font-bold tracking-tight text-ethio-ink">
                Ethio<span className="text-ethio-primary">Delala</span>
              </div>
              <div className="hidden text-[10px] text-ethio-muted -mt-0.5 sm:block">
                Powered by Ethio Telecom
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map(({ label, href, isRoute, icon: Icon }) =>
              isRoute ? (
                <NavLink
                  key={label}
                  to={href}
                  end={href === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
                      isActive
                        ? 'bg-ethio-tint text-ethio-primary font-semibold shadow-soft'
                        : 'text-ethio-muted hover:bg-ethio-tint hover:text-ethio-primary'
                    }`
                  }
                >
                  <Icon size={15} />
                  {label}
                </NavLink>
              ) : (
                <button
                  key={label}
                  onClick={() => handleAnchorNav(href)}
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-ethio-muted transition hover:bg-ethio-tint hover:text-ethio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                >
                  <Icon size={15} />
                  {label}
                </button>
              )
            )}
          </nav>

          {/* ── Right CTAs ── */}
          <div className="flex items-center gap-2">

            {searchOpen ? (
              <form onSubmit={handleSearchSubmit} className="hidden items-center gap-2 md:flex">
                <input
                  ref={searchInputRef}
                  value={searchQ}
                  onChange={e => setSearchQ(e.target.value)}
                  placeholder={isAuthenticated ? 'Search properties or people…' : 'Search properties…'}
                  className="w-56 rounded-xl border border-ethio-border bg-white px-3 py-2 text-sm text-ethio-ink outline-none transition focus:border-ethio-primary focus:ring-2 focus:ring-ethio-primary/20"
                  aria-label="Search"
                />
                <button type="submit" className="flex h-10 w-10 items-center justify-center rounded-xl bg-ethio-primary text-white hover:bg-ethio-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60" aria-label="Search">
                  <Search size={15} />
                </button>
                <button type="button" onClick={closeSearch} className="flex h-10 w-10 items-center justify-center rounded-xl text-ethio-muted hover:bg-ethio-tint hover:text-ethio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60" aria-label="Close search">
                  <X size={15} />
                </button>
              </form>
            ) : (
              <button
                onClick={() => {
                  if (!isAuthenticated && false) { navigate('/login'); return }
                  setSearchOpen(true)
                }}
                className="hidden h-10 w-10 items-center justify-center rounded-xl text-ethio-muted hover:bg-ethio-tint hover:text-ethio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 md:flex"
                aria-label="Search"
              >
                <Search size={16} />
              </button>
            )}

            {isAuthenticated && (
              <Link
                to="/conversations"
                className="relative hidden h-10 w-10 items-center justify-center rounded-xl text-ethio-muted hover:bg-ethio-tint hover:text-ethio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 md:flex"
                aria-label="My chats"
              >
                <MessageCircle size={16} />
              </Link>
            )}

            {isAuthenticated ? (
              <Link
                to="/list-property"
                className="hidden items-center gap-2 rounded-xl bg-ethio-accent px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:translate-y-[-1px] hover:bg-ethio-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 md:inline-flex"
              >
                <Plus size={16} /> List Properties
              </Link>
            ) : (
              <Link
                to="/login"
                state={{ intent: 'add-property' }}
                className="hidden items-center gap-2 rounded-xl border border-ethio-primary/20 bg-white px-4 py-2.5 text-sm font-semibold text-ethio-primary transition hover:bg-ethio-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 md:inline-flex"
              >
                <Plus size={16} /> List Properties
              </Link>
            )}

            {/* Authenticated: user dropdown */}
            {isAuthenticated ? (
              <div className="relative" ref={userRef}>
                <button
                  onClick={() => setUserOpen(o => !o)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 transition hover:bg-ethio-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                  aria-label="User menu"
                  aria-expanded={userOpen}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ethio-primary text-xs font-bold text-white select-none shadow-soft">
                    {user?.name?.[0]?.toUpperCase() ?? 'U'}
                  </div>
                  <span className="hidden max-w-[100px] truncate text-sm font-semibold text-ethio-ink sm:inline">
                    {user?.name}
                  </span>
                  <ChevronDown size={14} className="text-ethio-muted" />
                </button>

                {userOpen && (
                  <div className="absolute right-0 top-full mt-2 bg-white rounded-xl shadow-soft-lg border border-ethio-border overflow-hidden min-w-[200px] z-50">
                    <div className="px-4 py-3 border-b border-ethio-border">
                      <div className="text-sm font-semibold text-ethio-ink truncate">{user?.name}</div>
                      <div className="text-xs text-ethio-muted mt-0.5">{user?.phone || user?.phone_number}</div>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ethio-ink hover:bg-ethio-tint transition"
                    >
                      <User size={15} className="text-ethio-primary" /> My Profile
                    </Link>

                    <Link
                      to="/conversations"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ethio-ink hover:bg-ethio-tint transition"
                    >
                      <MessageCircle size={15} className="text-ethio-primary" /> My Chats
                    </Link>

                    <Link
                      to="/add-property"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ethio-ink hover:bg-ethio-tint transition"
                    >
                      <Plus size={15} className="text-ethio-primary" /> Add Property
                    </Link>

                    <div className="border-t border-ethio-border">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition"
                      >
                        <LogOut size={15} /> Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Sign In button */
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-ethio-primary rounded-xl hover:bg-ethio-primary-dark transition btn-shine shadow-soft"
              >
                Sign In <ArrowRight size={16} />
              </Link>
            )}

            {/* Mobile hamburger */}
            <button
              id="mobile-toggle"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-ethio-ink hover:bg-ethio-tint"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Mobile drawer ── */}
      {mobileOpen && (
        <div id="mobile-menu" className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-ethio-ink/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="mobile-menu open absolute right-0 top-0 bottom-0 w-80 bg-white shadow-soft-lg p-6 overflow-y-auto">
            {/* Drawer header */}
            <div className="flex items-center justify-between mb-6">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <Logo size={32} />
                <span className="font-display font-bold">
                  Ethio<span className="text-ethio-primary">Delala</span>
                </span>
              </Link>
              <button
                onClick={() => setMobileOpen(false)}
                className="w-9 h-9 rounded-lg hover:bg-ethio-tint flex items-center justify-center"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            {/* User info strip */}
            {isAuthenticated && (
              <div className="flex items-center gap-3 p-3 bg-ethio-tint rounded-xl mb-5">
                <div className="w-9 h-9 rounded-full bg-ethio-primary flex items-center justify-center text-white text-sm font-bold select-none">
                  {user?.name?.[0]?.toUpperCase() ?? 'U'}
                </div>
                <div>
                  <div className="text-sm font-semibold text-ethio-ink">{user?.name}</div>
                  <div className="text-xs text-ethio-muted">{user?.phone || user?.phone_number}</div>
                </div>
              </div>
            )}

            {/* Nav links */}
            <nav className="flex flex-col gap-1 mb-6">
              {NAV_LINKS.map(({ label, href, isRoute, icon: Icon }) =>
                isRoute ? (
                  <Link
                    key={label}
                    to={href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-ethio-ink transition hover:bg-ethio-tint"
                  >
                    <Icon size={16} className="text-ethio-primary" />
                    {label}
                  </Link>
                ) : (
                  <button
                    key={label}
                    onClick={() => { setMobileOpen(false); handleAnchorNav(href) }}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-ethio-ink transition hover:bg-ethio-tint"
                  >
                    <Icon size={16} className="text-ethio-primary" />
                    {label}
                  </button>
                )
              )}
            </nav>

            {/* Action buttons */}
            <div className="space-y-3">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 w-full py-3 px-4 bg-white border border-ethio-primary/30 text-ethio-primary font-semibold rounded-xl text-sm"
                  >
                    <User size={16} /> My Profile
                  </Link>
                  <Link
                    to="/conversations"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 w-full py-3 px-4 bg-white border border-ethio-primary/30 text-ethio-primary font-semibold rounded-xl text-sm"
                  >
                    <MessageCircle size={16} /> My Chats
                  </Link>
                  <Link
                    to="/list-property"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 w-full py-3 bg-ethio-accent text-white font-semibold rounded-xl text-sm"
                  >
                    <Plus size={16} /> List Properties
                  </Link>
                  <button
                    onClick={() => { handleLogout(); setMobileOpen(false) }}
                    className="w-full py-3 text-center border border-red-200 text-red-500 font-semibold rounded-xl bg-white text-sm"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    state={{ intent: 'add-property' }}
                    onClick={() => setMobileOpen(false)}
                    className="block w-full py-3 text-center bg-white border border-ethio-primary/30 text-ethio-primary font-semibold rounded-xl text-sm"
                  >
                    List Properties
                  </Link>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full py-3 text-center bg-ethio-primary text-white font-semibold rounded-xl text-sm"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
