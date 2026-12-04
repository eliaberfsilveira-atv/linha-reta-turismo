import Link from 'next/link'

export const metadata = {
  title: 'Cancelar inscrição | Linha Reta Turismo',
  robots: { index: false, follow: false },
}

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>
}) {
  const { success, error } = await searchParams
  const ok = success === 'true'

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 py-32 bg-lr-sand">
      <div className="text-center max-w-md">
        <h1 className="font-display font-extrabold text-3xl text-lr-navy mb-4">
          {ok ? 'Inscrição cancelada' : 'Não conseguimos cancelar'}
        </h1>
        <p className="text-lr-ink-soft mb-8">
          {ok
            ? 'Você não vai mais receber nossos emails. Se mudar de ideia, é só se inscrever de novo.'
            : error === 'token_missing'
              ? 'O link está incompleto. Use o link do rodapé de qualquer email nosso.'
              : 'O link é inválido ou já foi usado. Se continuar recebendo emails, fale com a gente pelo WhatsApp.'}
        </p>
        <Link href="/" className="btn-primary">Voltar para o início</Link>
      </div>
    </div>
  )
}
