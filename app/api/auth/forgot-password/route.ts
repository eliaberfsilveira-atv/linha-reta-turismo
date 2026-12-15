import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { rateLimit, clientIp } from '@/lib/rateLimit'
import { sendPasswordResetEmail, SITE_URL } from '@/lib/resend'

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) })

// Resposta sempre igual — não revela se o email existe ou é admin (evita enumeração de contas).
const GENERIC = { ok: true, message: 'Se este email tiver acesso ao painel, você vai receber um link em instantes.' }

export async function POST(req: NextRequest) {
  const started = Date.now()
  const ip = clientIp(req)
  if (!(await rateLimit(`forgot:ip:${ip}`, 5, 3600))) {
    return NextResponse.json({ error: 'Muitas tentativas. Tente novamente mais tarde.' }, { status: 429 })
  }

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
  const { email } = parsed.data

  try {
    // Limite por email também: impede bombardear a caixa de alguém
    if (await rateLimit(`forgot:email:${email}`, 3, 3600)) {
      const supabase = await createAdminClient()
      const { data, error } = await supabase.auth.admin.generateLink({ type: 'recovery', email })
      if (!error && data?.user && data.properties?.hashed_token) {
        const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle()
        if (admin) {
          // Link para NOSSA página: o token só é consumido quando a pessoa envia a nova senha,
          // então antivírus/pré-visualização de email que abrem o link não queimam o token.
          const link = `${SITE_URL}/admin/redefinir-senha?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery`
          const sent = await sendPasswordResetEmail(email, link)
          if (sent.error) console.error('Resend recusou email de recuperação:', sent.error.name, sent.error.message)
        }
      }
    }
  } catch (err) {
    console.error('Erro na recuperação de senha:', err instanceof Error ? err.message : 'desconhecido')
  }

  // Tempo mínimo de resposta para não vazar (por tempo) se a conta existe
  const elapsed = Date.now() - started
  if (elapsed < 900) await new Promise(r => setTimeout(r, 900 - elapsed))
  return NextResponse.json(GENERIC)
}
