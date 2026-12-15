import { createPublicClient } from '@/lib/supabase/public'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { whatsappUrl } from '@/lib/utils'
import DestinosFilter from '@/components/public/DestinosFilter'
import DestinationCard from '@/components/public/DestinationCard'

export const metadata: Metadata = {
  title: 'Destinos de viagem no Brasil',
  alternates: { canonical: '/destinos' },
  description: 'Explore todos os nossos destinos: Porto de Galinhas, Fernando de Noronha, Maceió, Natal, Gramado e muito mais.',
}

export const revalidate = 60

export default async function DestinosPage() {
  const supabase = createPublicClient()

  const { data: destinations } = await supabase
    .from('destinations').select('*').neq('status', 'inactive').order('sort_order')

  return (
    <>
      {/* Hero */}
      <section className="pt-24 pb-16 px-6 text-center" style={{ background: 'linear-gradient(160deg, #003A5D 0%, #002438 100%)' }}>
        <div className="text-lr-ocean font-bold text-sm uppercase tracking-widest mb-3">Explore o Brasil</div>
        <h1 className="font-display font-extrabold text-5xl md:text-6xl text-white tracking-tight mb-4">
          Nossos destinos
        </h1>
        <p className="text-white/60 text-lg max-w-xl mx-auto">
          Do Nordeste à Serra Gaúcha, cuide só de aproveitar. Nós cuidamos de tudo.
        </p>
      </section>

      <Suspense fallback={
        <section className="section">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(destinations ?? []).map(d => <DestinationCard key={d.id} d={d} />)}
          </div>
        </section>
      }>
        <DestinosFilter destinations={destinations ?? []} />
      </Suspense>

      {/* CTA */}
      <section className="section bg-white text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="section-title mb-4">Não encontrou o destino ideal?</h2>
          <p className="text-lr-ink-soft mb-8">Fale com a gente e montamos um roteiro personalizado para você.</p>
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="btn-primary">
            Falar no WhatsApp
          </a>
        </div>
      </section>
    </>
  )
}
