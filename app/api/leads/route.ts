import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { sendLeadNotification, sendLeadConfirmation } from '@/lib/resend'
import { rateLimit, clientIp } from '@/lib/rateLimit'
import { z } from 'zod'

const leadSchema = z.object({
  name:           z.string().trim().min(2, 'Nome muito curto').max(100),
  email:          z.string().trim().email('Email inválido').max(254),
  phone:          z.string().trim().regex(/^[0-9+()\s-]{8,20}$/, 'Telefone inválido').optional().or(z.literal('')),
  message:        z.string().trim().max(2000).optional(),
  destination_id: z.string().uuid().optional(),
  source:         z.enum(['contact_form', 'destination_page', 'blog', 'capture_page']).optional(),
  website:        z.string().optional(), // honeypot: humano nunca preenche
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    if (!body) return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })

    const parsed = leadSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    // Bot preencheu o campo invisível: finge sucesso, não grava nada
    if (parsed.data.website) return NextResponse.json({ success: true }, { status: 201 })

    // 5 envios por IP a cada 10 min
    if (!(await rateLimit(`leads:${clientIp(req)}`, 5, 600))) {
      return NextResponse.json({ error: 'Muitas tentativas. Tente de novo em alguns minutos.' }, { status: 429 })
    }

    const { name, email, phone, message, destination_id, source } = parsed.data
    const supabase = await createAdminClient()

    const { data: lead, error } = await supabase
      .from('leads')
      .insert({ name, email, phone: phone || null, message: message || null, destination_id, source: source || 'contact_form' })
      .select('id')
      .single()

    if (error) {
      console.error('Erro ao salvar lead', { code: error.code, message: error.message })
      return NextResponse.json({ error: 'Erro ao salvar contato' }, { status: 500 })
    }

    let destinationName: string | undefined
    if (destination_id) {
      const { data: dest } = await supabase
        .from('destinations')
        .select('name')
        .eq('id', destination_id)
        .single()
      destinationName = dest?.name
    }

    // Emails (Resend). Se falharem, o lead já está salvo — mas registra o motivo (sem PII) no log.
    const mails = await Promise.allSettled([
      sendLeadNotification({ name, email, phone, message, destination: destinationName }),
      sendLeadConfirmation({ name, email }),
    ])
    mails.forEach((r, i) => {
      const kind = i === 0 ? 'notificacao' : 'confirmacao'
      if (r.status === 'rejected') console.error(`Resend falhou (${kind}):`, String((r.reason as Error)?.message ?? r.reason).slice(0, 200))
      else if (r.value.error) console.error(`Resend recusou (${kind}):`, r.value.error.name, r.value.error.message)
    })

    return NextResponse.json({ success: true, id: lead.id }, { status: 201 })

  } catch (err) {
    console.error('Erro inesperado no lead', err instanceof Error ? err.message : 'desconhecido')
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
