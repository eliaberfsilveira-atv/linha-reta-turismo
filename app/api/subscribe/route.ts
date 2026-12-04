import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { sendWelcomeEmail } from '@/lib/resend'
import { rateLimit, clientIp } from '@/lib/rateLimit'
import { z } from 'zod'

const subscribeSchema = z.object({
  email:   z.string().trim().toLowerCase().email('Email inválido').max(254),
  name:    z.string().trim().max(100).optional(),
  source:  z.enum(['capture_page', 'contact_form', 'blog', 'manual']).optional(),
  // LGPD: o frontend exibe checkbox de consentimento antes de chamar esta rota
  consent: z.literal(true, { errorMap: () => ({ message: 'Consentimento LGPD obrigatório' }) }),
  website: z.string().optional(), // honeypot
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    if (!body) return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })

    const parsed = subscribeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    if (parsed.data.website) return NextResponse.json({ success: true }, { status: 201 })

    // 3 inscrições por IP a cada 10 min
    if (!(await rateLimit(`subscribe:${clientIp(req)}`, 3, 600))) {
      return NextResponse.json({ error: 'Muitas tentativas. Tente de novo em alguns minutos.' }, { status: 429 })
    }

    const { email, name, source } = parsed.data
    const supabase = await createAdminClient()

    // Sem double opt-in (email do domínio ainda inativo): email já cadastrado NÃO é
    // reativado nem sobrescrito por terceiros. Resposta idêntica pra não revelar quem está na lista.
    const { data: inserted, error } = await supabase
      .from('subscribers')
      .upsert(
        { email, name: name || null, source: source || 'capture_page', is_subscribed: true },
        { onConflict: 'email', ignoreDuplicates: true }
      )
      .select('unsubscribe_token')

    if (error) {
      console.error('Erro ao inscrever', { code: error.code, message: error.message })
      return NextResponse.json({ error: 'Erro ao processar inscrição' }, { status: 500 })
    }

    const isNew = (inserted?.length ?? 0) > 0
    if (isNew) {
      await sendWelcomeEmail({
        email,
        name,
        unsubscribeToken: inserted![0].unsubscribe_token ?? '',
      }).catch(() => console.error('Email de boas-vindas não enviado'))
    }

    return NextResponse.json({ success: true }, { status: 201 })

  } catch (err) {
    console.error('Erro na inscrição', err instanceof Error ? err.message : 'desconhecido')
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
