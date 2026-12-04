'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import DestinationCard from '@/components/public/DestinationCard'
import type { Destination } from '@/types/database'

const CATEGORIES = [
  { value: 'all',           label: 'Todos' },
  { value: 'nordeste',      label: 'Nordeste' },
  { value: 'nacional',      label: 'Brasil' },
  { value: 'internacional', label: 'Internacional' },
  { value: 'cruzeiro',      label: 'Cruzeiros' },
]

// Filtro no navegador: a página /destinos fica estática (ISR) e o ?categoria= continua
// funcionando em links compartilhados, sem renderizar no servidor a cada visita.
export default function DestinosFilter({ destinations }: { destinations: Destination[] }) {
  const params   = useSearchParams()
  const router   = useRouter()
  const pathname = usePathname()
  const active   = params.get('categoria') || 'all'
  const list     = active === 'all' ? destinations : destinations.filter(d => d.category === active)

  function select(value: string) {
    router.replace(value === 'all' ? pathname : `${pathname}?categoria=${value}`, { scroll: false })
  }

  return (
    <>
      <section className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto scrollbar-thin" role="group" aria-label="Filtrar por categoria">
          {CATEGORIES.map(cat => {
            const on = active === cat.value
            return (
              <button key={cat.value} type="button" onClick={() => select(cat.value)} aria-pressed={on}
                className="shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all"
                style={{
                  background: on ? '#003A5D' : 'transparent',
                  color:      on ? 'white'   : '#3A4D5C',
                  border:     on ? '1px solid #003A5D' : '1px solid #e5e7eb',
                }}>
                {cat.label}
              </button>
            )
          })}
        </div>
      </section>

      <section className="section">
        <div className="max-w-7xl mx-auto">
          {!list.length ? (
            <div className="text-center py-20">
              <h2 className="font-display font-bold text-2xl text-lr-navy mb-2">Em breve novos destinos aqui</h2>
              <p className="text-lr-ink-soft">Fale com a gente pelo WhatsApp e montamos um roteiro sob medida.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {list.map(d => <DestinationCard key={d.id} d={d} />)}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
