import { Search, ShieldCheck, KeyRound, CheckCircle2, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const STEPS = [
  {
    num: '01',
    icon: Search,
    title: 'Search Property',
    desc: 'Browse verified listings with transparent pricing and real photos. Filter by sub-city, budget, beds, and amenities.',
    facts: ['12,000+ listings', '11 sub-cities covered'],
    accent: false,
  },
  {
    num: '02',
    icon: ShieldCheck,
    title: 'Verify & Connect',
    desc: 'Every listing is independently verified. Connect directly with ID-verified property owners, schedule tours, ask questions.',
    facts: ['ID-verified owners', '24/7 support'],
    accent: false,
  },
  {
    num: '03',
    icon: KeyRound,
    title: 'Close the Deal',
    desc: 'Finalize directly with the owner through transparent contracts and a smooth, guided key handover. Move in with complete peace of mind.',
    facts: ['Direct owner contact', 'Move-in support'],
    accent: true,
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 lg:py-28 relative overflow-hidden"
      style={{ background:'linear-gradient(180deg, #EBF5FB 0%, #F0F8FF 60%, #ffffff 100%)' }}>

      {/* Decorative blobs */}
      <div className="absolute top-12 left-10 w-40 h-40 rounded-full bg-ethio-accent/10 blur-3xl float pointer-events-none" />
      <div className="absolute bottom-12 right-10 w-56 h-56 rounded-full bg-ethio-primary/8 blur-3xl float-slow pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 lg:px-6 relative">

        {/* Header */}
        <div className="text-center mb-14 reveal">
          <div className="section-chip mb-4 inline-flex">
            <CheckCircle2 size={11} /> HOW IT WORKS
          </div>
          <h2 className="font-display font-bold text-3xl lg:text-4xl text-ethio-ink mb-3" style={{ letterSpacing:'-0.025em' }}>
            Three simple steps to your{' '}
            <span className="gradient-text-primary">new home</span>
          </h2>
          <p className="text-ethio-muted max-w-xl mx-auto text-sm lg:text-base leading-relaxed">
            From discovery to keys in your hand — transparent, secure, and surprisingly fast.
          </p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {STEPS.map((s, idx) => {
            const Icon = s.icon
            return (
              <div key={s.num} className="relative reveal" style={{ transitionDelay:`${idx * 0.12}s` }}>
                {/* Connector line on desktop */}
                {idx < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-16 left-full w-full h-px z-0"
                    style={{ background:'linear-gradient(90deg, #B3D9F5, transparent)', transform:'translateX(-50%)' }} />
                )}

                <div className={`relative rounded-card-xl border h-full flex flex-col transition-all duration-300 hover:-translate-y-1 ${
                  s.accent
                    ? 'border-ethio-primary/20'
                    : 'border-ethio-border'
                }`}
                  style={{
                    background: s.accent
                      ? 'linear-gradient(145deg, #E3F2FD 0%, #ffffff 100%)'
                      : '#ffffff',
                    boxShadow: s.accent
                      ? '0 4px 20px -6px rgba(1,87,155,0.2), 0 1px 4px rgba(1,87,155,0.06)'
                      : '0 2px 12px rgba(1,87,155,0.06), 0 1px 3px rgba(1,87,155,0.04)',
                    padding:'28px',
                  }}>

                  {/* Step number + label */}
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex items-center justify-center font-display font-black text-sm text-white rounded-xl"
                      style={{
                        width:40, height:40, flexShrink:0,
                        background: s.accent
                          ? 'linear-gradient(145deg, #29B6F6 0%, #01579B 100%)'
                          : 'linear-gradient(145deg, #0d6da5 0%, #013d6e 100%)',
                        boxShadow: s.accent
                          ? '0 4px 14px -4px rgba(41,182,246,0.55)'
                          : '0 4px 14px -4px rgba(1,87,155,0.4)',
                      }}>
                      {s.num}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: s.accent ? '#29B6F6' : '#01579B' }}>
                      Step {idx + 1}
                    </span>
                  </div>

                  {/* Icon */}
                  <div className="w-16 h-16 mx-auto my-2 rounded-2xl flex items-center justify-center mb-5"
                    style={{
                      background: s.accent
                        ? 'linear-gradient(135deg, #54C5F8 0%, #29B6F6 100%)'
                        : '#E3F2FD',
                      boxShadow: s.accent
                        ? '0 8px 20px -6px rgba(41,182,246,0.4)'
                        : '0 4px 14px -4px rgba(1,87,155,0.15)',
                    }}>
                    <Icon size={30} style={{ color: s.accent ? '#ffffff' : '#01579B' }} />
                  </div>

                  <h3 className="font-display font-bold text-xl text-ethio-ink text-center mb-3">{s.title}</h3>
                  <p className="text-sm text-ethio-muted text-center leading-relaxed flex-1">{s.desc}</p>

                  <div className="mt-5 pt-5 flex items-center justify-center gap-5 text-xs text-ethio-muted"
                    style={{ borderTop:'1px solid #E3F2FD' }}>
                    {s.facts.map((f, i) => (
                      <span key={i} className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} style={{ color: s.accent ? '#29B6F6' : '#01579B', flexShrink:0 }} />
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* CTA */}
        <div className="text-center mt-12 reveal">
          <Link to="/properties"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ethio-primary hover:gap-3 transition-all duration-200">
            Browse all properties <ArrowRight size={15} />
          </Link>
        </div>

      </div>
    </section>
  )
}
