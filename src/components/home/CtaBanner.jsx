import { Zap, Plus, ShieldCheck, Users, MapPin, ArrowRight, Star, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from '../Logo.jsx'

const TRUST_ITEMS = [
  { icon: ShieldCheck, label: '100% Verified',  sub: 'Every listing authenticated' },
  { icon: Users,       label: '12,000+ Users',  sub: 'Growing community' },
  { icon: Star,        label: '4.9 Rating',     sub: 'Platform satisfaction' },
]

export default function CtaBanner() {
  return (
    <section className="py-16 lg:py-20"
      style={{ background:'linear-gradient(180deg, #EBF5FB 0%, #F0F8FF 100%)' }}>
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <div className="rounded-card-2xl relative overflow-hidden"
          style={{
            background:'linear-gradient(135deg, #0a1628 0%, #0D1B2A 55%, #013d6e 100%)',
            padding:'48px 40px 48px 48px',
            boxShadow:'0 24px 64px -20px rgba(1,87,155,0.45)',
          }}>

          {/* Decorative orbs */}
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full float pointer-events-none"
            style={{ background:'radial-gradient(circle, rgba(41,182,246,0.18) 0%, transparent 60%)' }} />
          <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full float-slow pointer-events-none"
            style={{ background:'radial-gradient(circle, rgba(1,87,155,0.35) 0%, transparent 60%)' }} />
          <div className="absolute top-1/2 right-1/4 w-4 h-4 rounded-full float-fast pointer-events-none"
            style={{ background:'rgba(41,182,246,0.5)', boxShadow:'0 0 10px rgba(41,182,246,0.5)' }} />
          <div className="absolute top-1/3 right-1/3 w-2 h-2 rounded-full float pointer-events-none"
            style={{ background:'rgba(255,255,255,0.25)' }} />

          <div className="relative grid md:grid-cols-2 gap-10 items-center">

            {/* Left: copy */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-5"
                style={{ background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.12)', color:'#54C5F8' }}>
                <Zap size={12} /> FREE TO START
              </div>
              <h2 className="font-display font-bold text-3xl lg:text-5xl text-white leading-tight mb-4" style={{ letterSpacing:'-0.03em' }}>
                Own a property?{' '}
                <br />
                <span className="gradient-text">List it free in 5 min.</span>
              </h2>
              <p className="leading-relaxed mb-8 max-w-md text-sm lg:text-base" style={{ color:'rgba(255,255,255,0.65)' }}>
                Join thousands of verified property owners already using EthioDelala. Get verified, receive inquiries, and close deals — all in one place.
              </p>

              {/* CTA buttons */}
              <div className="flex flex-wrap gap-3 mb-8">
                <Link to="/register"
                  className="inline-flex items-center gap-2 text-sm font-bold text-ethio-ink rounded-full transition-all duration-200 hover:-translate-y-px btn-shine"
                  style={{
                    padding:'12px 24px',
                    background:'linear-gradient(145deg, #29B6F6 0%, #54C5F8 100%)',
                    boxShadow:'0 4px 16px -4px rgba(41,182,246,0.55), inset 0 1px 0 rgba(255,255,255,0.3)',
                  }}>
                  <Plus size={16} /> Get Started Free
                </Link>
                <Link to="/properties"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-white rounded-full transition-all duration-200 hover:-translate-y-px"
                  style={{
                    padding:'12px 24px',
                    background:'rgba(255,255,255,0.08)',
                    border:'1px solid rgba(255,255,255,0.15)',
                  }}>
                  Browse Properties <ArrowRight size={15} />
                </Link>
              </div>

              {/* Trust items */}
              <div className="flex flex-wrap gap-4">
                {TRUST_ITEMS.map(({ icon: Icon, label, sub }) => (
                  <div key={label} className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background:'rgba(41,182,246,0.15)', border:'1px solid rgba(41,182,246,0.2)' }}>
                      <Icon size={14} style={{ color:'#54C5F8' }} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{label}</div>
                      <div className="text-[10px]" style={{ color:'rgba(255,255,255,0.5)' }}>{sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: animated logo stage */}
            <div className="relative">
              <div className="relative h-96 flex items-center justify-center">
                <div className="logo-stage absolute inset-0 flex items-center justify-center">
                  <div className="logo-ring logo-ring-1" />
                  <div className="logo-ring logo-ring-2" />
                  <div className="logo-ring logo-ring-3" />
                  <div className="orbit">
                    <div className="orbit-dot orbit-dot-1" />
                    <div className="orbit-dot orbit-dot-2" />
                    <div className="orbit-dot orbit-dot-3" />
                    <div className="orbit-dot orbit-dot-4" />
                  </div>
                  <div className="logo-glow" />
                  <div className="logo-conic" />
                  <div className="logo-core">
                    <div className="logo-hex">
                      <Logo size={64} variant="white" />
                    </div>
                    <div className="logo-pin">
                      <MapPin size={12} className="text-white" />
                    </div>
                  </div>
                </div>

                <div className="logo-wordmark">
                  <span className="logo-wordmark-text">Ethio</span>
                  <span className="logo-wordmark-accent">Delala</span>
                </div>

                {/* Side cards */}
                <div className="logo-side-card logo-side-card-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ background:'rgba(41,182,246,0.2)' }}>
                      <ShieldCheck size={16} style={{ color:'#54C5F8' }} />
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider" style={{ color:'rgba(255,255,255,0.55)' }}>Verified</div>
                      <div className="text-xs font-semibold text-white">100% Listings</div>
                    </div>
                  </div>
                </div>

                <div className="logo-side-card logo-side-card-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ background:'rgba(1,87,155,0.3)' }}>
                      <Users size={16} style={{ color:'#29B6F6' }} />
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider" style={{ color:'rgba(255,255,255,0.55)' }}>Trusted by</div>
                      <div className="text-xs font-semibold text-white">12,000+ Users</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  )
}
