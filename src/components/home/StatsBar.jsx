import { useEffect, useRef, useState } from 'react'
import { Building2, MapPin, UserCheck, Star } from 'lucide-react'

const STATS = [
  { target: 12000, suffix: '+', label: 'Verified Listings',    icon: Building2 },
  { target: 11,    suffix: '',  label: 'Sub-Cities Covered',   icon: MapPin },
  { target: 2400,  suffix: '+', label: 'ID-Checked Sellers',   icon: UserCheck },
  { target: 98,    suffix: '%', label: 'Satisfaction Rate',    icon: Star },
]

function Counter({ target }) {
  const [val, setVal] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true
        const dur = 1600
        const start = performance.now()
        const tick = (now) => {
          const p = Math.min((now - start) / dur, 1)
          const eased = 1 - Math.pow(1 - p, 3)
          setVal(Math.floor(eased * target))
          if (p < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
        io.disconnect()
      }
    }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [target])

  return <span ref={ref} className="stat-num">{val.toLocaleString()}</span>
}

export default function StatsBar() {
  return (
    <section className="py-14 relative overflow-hidden"
      style={{ background:'linear-gradient(135deg, #0a1628 0%, #01579B 60%, #013d6e 100%)' }}>
      {/* Radial overlays */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background:'radial-gradient(circle at 0% 50%, rgba(255,255,255,0.06) 0%, transparent 50%), radial-gradient(circle at 100% 50%, rgba(41,182,246,0.18) 0%, transparent 50%)' }} />

      <div className="max-w-7xl mx-auto px-4 lg:px-6 relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 lg:gap-8">
          {STATS.map((s, i) => {
            const Icon = s.icon
            return (
              <div key={s.label} className="reveal text-center" style={{ transitionDelay:`${i * 0.1}s` }}>
                {/* Icon circle */}
                <div className="mx-auto mb-3 flex items-center justify-center rounded-2xl"
                  style={{
                    width:48, height:48,
                    background:'rgba(255,255,255,0.1)',
                    border:'1px solid rgba(255,255,255,0.15)',
                    boxShadow:'inset 0 1px 0 rgba(255,255,255,0.12)',
                  }}>
                  <Icon size={20} style={{ color:'#54C5F8' }} />
                </div>

                {/* Number */}
                <div className="font-display font-black text-4xl lg:text-5xl text-white leading-none mb-1">
                  <Counter target={s.target} />
                  <span style={{ color:'#54C5F8' }}>{s.suffix}</span>
                </div>

                {/* Label */}
                <div className="text-xs font-medium mt-1.5" style={{ color:'rgba(255,255,255,0.65)' }}>
                  {s.label}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
