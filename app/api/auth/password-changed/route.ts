import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { rateLimit, clientIp } from '@/lib/rateLimit'
import { sendPasswordChangedEmail } from '@/lib/resend'

// Chamada logo após a troca de senha: avisa o dono da conta por email (alerta de segurança).
export async function POST(req: NextRequest) {
  const user = await requireAdmin()
  if (!user?.email) return NextResponse.json({ error: 'Não autorizado' }, { status: 403 })
  if (!(await rateLimit(`pwchanged:${user.id}`, 3, 3600))) return NextResponse.json({ ok: true })

  const sent = await sendPasswordChangedEmail(user.email, clientIp(req))
  if (sent.error) console.error('Resend recusou aviso de senha alterada:', sent.error.name, sent.error.message)
  return NextResponse.json({ ok: true })
}
