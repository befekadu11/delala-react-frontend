import { BadgeCheck, Phone, IdCard, FileCheck, Crown, ShieldCheck, ArrowRight } from 'lucide-react'

const STEPS = [
  { icon: Phone,     label: 'Phone OTP',  sub: 'Instant verification',    color:'#01579B', bg:'#E3F2FD' },
  { icon: IdCard,    label: 'ID Check',   sub: 'Kebele + National ID',    color:'#0d6da5', bg:'#EBF5FB' },
  { icon: FileCheck, label: 'Ownership',  sub: 'Title deed reviewed',     color:'#01579B', bg:'#E3F2FD' },
  { icon: Crown,     label: 'Certified',  sub: 'Top-tier sellers',        color:'#ffffff', bg:'linear-gradient(135deg,#29B6F6,#01579B)', accent:true },
]

export default function VerifiedShowcase() {
  return (
    <section className="py-16 relative overflow-hidden"
      style={{ background:'linear-gradient(180deg, #EBF5FB 0%, #F0F8FF 100%)' }}>
      <div className="max-w-7xl mx-auto px-4 lg:px-6">

        <div className="rounded-card-2xl border border-ethio-border/60 overflow-hidden relative reveal"
          style={{
            background:'#ffffff',
            boxShadow:'0 4px 20px rgba(1,87,155,0.08), 0 20px 60px -20px rgba(1,87,155,0.12)',
            padding:'32px 28px',
          }}>

          {/* Decorative circles */}
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-25 pointer-events-none"
            style={{ background:'radial-gradient(circle, #E3F2FD, transparent)' }} />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full opacity-20 pointer-events-none"
            style={{ background:'radial-gradient(circle, #B3D9F5, transparent)' }} />

          <div className="relative grid lg:grid-cols-12 gap-8 items-center">

            {/* Text */}
            <div className="lg:col-span-4">
              <div className="section-chip mb-4">
                <BadgeCheck size={11} /> VERIFIED BY ETHIODELALA
              </div>
              <h2 className="font-display font-bold text-2xl lg:text-3xl text-ethio-ink leading-tight mb-3" style={{ letterSpacing:'-0.025em' }}>
                Every listing,{' '}
                <span className="gradient-text-primary">independently verified</span>
              </h2>
              <p className="text-sm text-ethio-muted leading-relaxed mb-5">
                From ownership documents to identity verification — we don't list what we haven't verified. That's our promise to every buyer and renter.
              </p>
              <a href="#how-it-works"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ethio-primary hover:gap-2.5 transition-all duration-200">
                <ShieldCheck size={14} /> Learn more <ArrowRight size={14} />
              </a>
            </div>

            {/* Steps grid */}
            <div className="lg:col-span-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {STEPS.map(({ icon: Icon, label, sub, color, bg, accent }) => (
                  <div key={label}
                    className="text-center rounded-card p-5 transition-all duration-300 hover:-translate-y-1"
                    style={{
                      background: accent ? 'linear-gradient(145deg, #E3F2FD 0%, #fff 100%)' : '#F5FAFF',
                      border: accent ? '1.5px solid rgba(1,87,155,0.2)' : '1px solid #D6E8F7',
                      boxShadow: accent
                        ? '0 4px 16px -4px rgba(1,87,155,0.2)'
                        : '0 2px 8px -3px rgba(1,87,155,0.08)',
                    }}>
                    <div className="w-12 h-12 mx-auto mb-3 rounded-full flex items-center justify-center"
                      style={{ background: bg instanceof String || typeof bg === 'string' ? bg : bg, boxShadow:`0 4px 12px -4px rgba(1,87,155,0.25)` }}>
                      <Icon size={18} style={{ color }} />
                    </div>
                    <div className="text-xs font-bold text-ethio-ink">{label}</div>
                    <div className="text-[10px] text-ethio-muted mt-0.5">{sub}</div>
                  </div>
                ))}
              </div>

              {/* Trust bar */}
              <div className="mt-4 flex items-center gap-2 flex-wrap">
                {['100% Verified listings', 'ID-checked owners', 'Document reviewed'].map(t => (
                  <span key={t} className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full"
                    style={{ background:'#E3F2FD', color:'#01579B', border:'1px solid rgba(1,87,155,0.12)' }}>
                    <BadgeCheck size={11} /> {t}
                  </span>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  )
}
