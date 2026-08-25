import { ArrowRight, Check, Users, Tag, Languages, Lock, ShieldCheck, Star } from 'lucide-react'

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Verified Ownership',
    desc: 'Every listing backed by ownership documents. Transact with complete confidence and zero doubt.',
    color: '#01579B',
    bg: '#E3F2FD',
  },
  {
    icon: Tag,
    title: 'Transparent Pricing',
    desc: 'Every fee and charge shown upfront — no hidden costs, no surprises at closing.',
    color: '#0d6da5',
    bg: '#EBF5FB',
  },
  {
    icon: Languages,
    title: 'Multi-language',
    desc: 'Full support in English, Amharic, and Afan Oromo. Speak your language.',
    color: '#01579B',
    bg: '#E3F2FD',
  },
  {
    icon: Lock,
    title: 'Secure Platform',
    desc: 'End-to-end verified listings, direct owner contact, and secure online communication.',
    color: '#0d6da5',
    bg: '#EBF5FB',
  },
]

const POINTS = [
  { title: '4-Level Verification',  sub: 'Phone, ID, and ownership docs — every layer independently checked.' },
  { title: 'Transparent Pricing',   sub: 'No hidden fees. All costs visible before you commit.' },
  { title: 'Remote Browsing',       sub: 'Photo and video tours. Explore properties from anywhere.' },
  { title: 'Trusted by Thousands',  sub: '12,000+ listings, 2,400+ verified property owners.' },
]

export default function WhyEthioDelala() {
  return (
    <section id="why-ethiodelala" className="py-20 lg:py-28 relative overflow-hidden"
      style={{ background:'linear-gradient(180deg, #ffffff 0%, #f5faff 40%, #eef6fc 100%)' }}>
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-40"
          style={{ background:'radial-gradient(circle, rgba(41,182,246,0.14) 0%, transparent 70%)', transform:'translate(30%, -30%)' }} />
        <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full opacity-25"
          style={{ background:'radial-gradient(circle, rgba(1,87,155,0.12) 0%, transparent 70%)', transform:'translate(-30%, 30%)' }} />
        <div className="absolute top-1/2 left-1/2 w-64 h-64 rounded-full opacity-20"
          style={{ background:'radial-gradient(circle, rgba(41,182,246,0.08) 0%, transparent 70%)', transform:'translate(-50%,-50%)' }} />
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-6 relative">
        <div className="grid lg:grid-cols-12 gap-14 lg:gap-16 items-center">

          {/* Left — copy */}
          <div className="lg:col-span-5 reveal">
            <div className="section-chip mb-4">
              <Star size={11} /> WHY ETHIODELALA
            </div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink mb-4 leading-tight" style={{ letterSpacing:'-0.025em' }}>
              More than listings —{' '}
              <span className="gradient-text-primary">a complete trust system</span>
            </h2>
            <p className="text-ethio-muted leading-relaxed mb-8 max-w-md">
              We built EthioDelala to solve the most painful parts of renting or buying property in Ethiopia. No more fraud, unverified listings, or hidden fees.
            </p>

            <div className="space-y-4 mb-8">
              {POINTS.map((p, i) => (
                <div key={p.title} className="flex items-start gap-3 reveal" style={{ transitionDelay: `${i * 0.08}s` }}>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 verified-badge">
                    <Check size={13} className="text-white" />
                  </div>
                  <div>
                    <div className="font-semibold text-ethio-ink text-sm">{p.title}</div>
                    <div className="text-xs text-ethio-muted mt-0.5">{p.sub}</div>
                  </div>
                </div>
              ))}
            </div>

            <a href="#how-it-works"
              className="inline-flex items-center gap-2 text-sm font-semibold text-ethio-primary hover:gap-3 transition-all duration-200">
              See how it works <ArrowRight size={15} />
            </a>
          </div>

          {/* Right — feature cards */}
          <div className="lg:col-span-7 reveal">
            <div className="grid sm:grid-cols-2 gap-4">
              {FEATURES.map(({ icon: Icon, title, desc, color, bg }, i) => (
                <div key={title}
                  className="ios-card p-6 reveal"
                  style={{ transitionDelay: `${i * 0.1}s` }}>
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-300 hover:scale-110"
                    style={{ background: bg, boxShadow:`0 6px 18px -4px ${color}28` }}>
                    <Icon size={22} style={{ color }} />
                  </div>
                  <h3 className="font-display font-bold text-ethio-ink mb-2 text-base">{title}</h3>
                  <p className="text-sm text-ethio-muted leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
