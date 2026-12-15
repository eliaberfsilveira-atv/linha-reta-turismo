import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Receba ofertas de viagem',
  description: 'Cadastre seu email e receba promoções e roteiros exclusivos da Linha Reta Turismo.',
  alternates: { canonical: '/captura' },
}

export default function CapturaLayout({ children }: { children: React.ReactNode }) {
  return children
}
