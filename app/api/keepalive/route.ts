import { NextResponse } from 'next/server'
import { createPublicClient } from '@/lib/supabase/public'

// Chamado diariamente pelo Vercel Cron (vercel.json).
// O plano free do Supabase pausa o projeto após ~7 dias sem atividade;
// quando pausado, todas as páginas travam até dar timeout. Esta consulta leve evita isso.
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const { error } = await createPublicClient().from('destinations').select('id').limit(1)
  if (error) {
    console.error('keepalive falhou:', error.message)
    return NextResponse.json({ ok: false }, { status: 503 })
  }
  return NextResponse.json({ ok: true })
}
