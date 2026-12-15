'use client'

import Counter from './Counter'
import SplitText from '@/components/motion/SplitText'
import Magnetic from '@/components/motion/Magnetic'

const STATS = [
  { target: 500, prefix: '+', suffix: '', label: 'Viajantes atendidos' },
  { target: 5,   prefix: '',  suffix: '★', label: 'Avaliação média'    },
  { target: 48,  prefix: '',  suffix: 'h', label: 'Resposta garantida' },
]

export default function HeroContent() {
  return (
    <div className="relative z-10 flex-1 flex flex-col justify-center px-6 md:px-16 pb-24 pt-8">
      <div className="max-w-3xl">

        {/* Badge */}
        <div
          className="lr-rise inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest"
          style={{ background: 'rgba(255,194,71,0.15)', color: '#FFC247', border: '1px solid rgba(255,194,71,0.3)' }}
        >
          ✦ Especialistas em destinos brasileiros
        </div>

        {/* Título com SplitText */}
        <h1 className="font-display font-extrabold text-5xl md:text-7xl text-white leading-[0.95] tracking-tight mb-6">
          <span className="block overflow-hidden">
            <SplitText text="Do sonho" delay={0.1} by="word" />
          </span>
          <span className="block overflow-hidden" style={{ color: '#FFC247' }}>
            <SplitText text="ao destino," delay={0.25} by="word" />
          </span>
          <span className="block overflow-hidden">
            <SplitText text="sem desvio." delay={0.4} by="word" />
          </span>
        </h1>

        {/* Subtítulo */}
        <p
          style={{ animationDelay: '0.35s' }}
          className="lr-rise text-white/70 text-lg md:text-xl leading-relaxed mb-10 max-w-xl"
        >
          Pacotes completos para os destinos mais bonitos do Brasil.
          Nós cuidamos de tudo para você viver a viagem dos seus sonhos.
        </p>

        {/* CTAs com efeito magnético */}
        <div style={{ animationDelay: '0.5s' }} className="lr-rise flex flex-wrap gap-4">
          <Magnetic strength={0.3}>
            <a href="#destinos" className="btn-primary">
              Ver destinos
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </a>
          </Magnetic>
          <Magnetic strength={0.2}>
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '5581985396158'}?text=${encodeURIComponent('Olá! Vim pelo site e quero montar um roteiro personalizado.')}`}
              target="_blank" rel="noopener noreferrer"
              className="btn-outline"
            >
              Montar roteiro personalizado
            </a>
          </Magnetic>
        </div>

        {/* Stats com counter */}
        <div
          style={{ animationDelay: '0.7s' }}
          className="lr-fade flex flex-wrap gap-10 mt-16 pt-10 border-t border-white/10"
        >
          {STATS.map((stat, i) => (
            <div key={stat.label} className="lr-rise" style={{ animationDelay: `${0.75 + i * 0.1}s` }}>
              <div className="font-display font-extrabold text-3xl" style={{ color: '#FFC247' }}>
                <Counter target={stat.target} prefix={stat.prefix} suffix={stat.suffix} duration={1600} />
              </div>
              <div className="text-white/50 text-sm mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <button
        type="button"
        aria-label="Rolar até os destinos"
        style={{ animationDelay: '1.2s' }}
        className="lr-fade absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 cursor-pointer"
        onClick={() => document.getElementById('destinos')?.scrollIntoView({ behavior: 'smooth' })}
      >
        <span aria-hidden="true" className="text-white/40 text-xs font-medium tracking-widest uppercase">Explorar</span>
        <div aria-hidden="true" className="animate-[float_1.5s_ease-in-out_infinite] motion-reduce:animate-none">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2">
            <path d="M6 9l6 6 6-6"/>
          </svg>
        </div>
      </button>
    </div>
  )
}
