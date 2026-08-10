import Link from 'next/link'

export const metadata = {
  title: 'Página não encontrada | Linha Reta Turismo',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 py-24"
      style={{ background: 'linear-gradient(160deg, #F8F4EA 0%, #F1EADA 100%)' }}>
      <div className="text-center max-w-lg">
        <div className="font-display font-extrabold text-lr-ocean/20 text-[7rem] leading-none mb-2" aria-hidden="true">
          404
        </div>
        <h1 className="font-display font-extrabold text-3xl md:text-4xl text-lr-navy mb-4">
          Esse destino ainda não existe no mapa
        </h1>
        <p className="text-lr-ink-soft text-lg mb-10 max-w-md mx-auto">
          A página que você procura pode ter mudado de endereço ou nunca existiu.
          Mas o resto da viagem continua por aqui.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/" className="btn-primary">
            Voltar para o início
          </Link>
          <Link href="/destinos"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-display font-bold text-sm border-2 border-lr-navy text-lr-navy hover:bg-lr-navy/5 transition-colors">
            Ver destinos
          </Link>
        </div>
      </div>
    </div>
  )
}
