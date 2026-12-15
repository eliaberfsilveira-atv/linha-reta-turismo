import 'server-only'
import { Resend } from 'resend'

// Limpa espaços, quebras de linha e aspas que costumam vir ao colar a chave no painel da Vercel
export const RESEND_KEY = (process.env.RESEND_API_KEY ?? '').trim().replace(/^["']|["']$/g, '').trim()
export const resend = new Resend(RESEND_KEY)

export const FROM_EMAIL  = process.env.RESEND_FROM_EMAIL  || 'contato@linharetaturismo.com.br'
export const FROM_NAME   = process.env.RESEND_FROM_NAME   || 'Linha Reta Turismo'
export const SITE_URL    = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.linharetaturismo.com.br'
const WA_NUMBER           = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '5581985396158'

// Dados de formulário público vão pro HTML do email sem passar por sanitização — escapar sempre.
function escapeHtml(s: string | undefined | null): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Envia email de confirmação de lead
export async function sendLeadNotification(data: {
  name: string
  email: string
  phone?: string
  message?: string
  destination?: string
}) {
  return resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: [process.env.ADMIN_EMAIL || FROM_EMAIL],
    subject: `🧭 Novo lead: ${data.name}${data.destination ? ` — ${data.destination}` : ''}`,
    html: `
      <h2>Novo contato recebido</h2>
      <p><strong>Nome:</strong> ${escapeHtml(data.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
      ${data.phone ? `<p><strong>Telefone:</strong> ${escapeHtml(data.phone)}</p>` : ''}
      ${data.destination ? `<p><strong>Destino de interesse:</strong> ${escapeHtml(data.destination)}</p>` : ''}
      ${data.message ? `<p><strong>Mensagem:</strong> ${escapeHtml(data.message)}</p>` : ''}
      <hr />
      <p><a href="${SITE_URL}/admin/leads">Ver todos os leads no painel</a></p>
    `,
  })
}

// Envia confirmação para o cliente
export async function sendLeadConfirmation(data: { name: string; email: string }) {
  return resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: [data.email],
    subject: 'Recebemos seu contato! Em breve retornaremos 🧭',
    html: `
      <p>Olá, <strong>${escapeHtml(data.name)}</strong>!</p>
      <p>Recebemos seu contato e em breve nossa equipe entrará em contato com você.</p>
      <p>Enquanto isso, você pode nos chamar diretamente no WhatsApp:</p>
      <p><a href="https://wa.me/${WA_NUMBER}">👉 Falar no WhatsApp</a></p>
      <p>Até logo,<br /><strong>Equipe Linha Reta Turismo</strong></p>
    `,
  })
}

// Envia email de boas-vindas ao subscrever
export async function sendWelcomeEmail(data: {
  name?: string
  email: string
  unsubscribeToken: string
}) {
  return resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: [data.email],
    subject: 'Bem-vindo à Linha Reta! Você está dentro 🌊',
    html: `
      <p>Olá${data.name ? `, <strong>${escapeHtml(data.name)}</strong>` : ''}!</p>
      <p>Você agora faz parte da lista da <strong>Linha Reta Turismo</strong>.</p>
      <p>Em breve você receberá as melhores ofertas, destinos exclusivos e dicas de viagem direto aqui.</p>
      <p>Até a próxima aventura!</p>
      <p><strong>Equipe Linha Reta Turismo</strong></p>
      <hr style="margin-top:40px" />
      <p style="font-size:12px;color:#888">
        Não quer mais receber nossos emails?
        <a href="${SITE_URL}/api/unsubscribe?token=${encodeURIComponent(data.unsubscribeToken)}">Clique aqui para cancelar</a>
      </p>
    `,
  })
}

// Link de redefinição de senha do painel (expira conforme config do Supabase Auth, padrão 1h)
export async function sendPasswordResetEmail(to: string, link: string) {
  return resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: [to],
    subject: 'Redefinir sua senha do painel Linha Reta',
    html: `
      <p>Recebemos um pedido para redefinir a senha do painel administrativo.</p>
      <p><a href="${escapeHtml(link)}" style="display:inline-block;background:#FFC247;color:#003A5D;padding:12px 20px;border-radius:10px;font-weight:bold;text-decoration:none">Criar nova senha</a></p>
      <p style="font-size:13px;color:#555">O link vale por 1 hora e só pode ser usado uma vez.</p>
      <p style="font-size:13px;color:#555">Se não foi você, ignore este email — sua senha atual continua valendo.</p>
    `,
  })
}

// Alerta de segurança após troca de senha
export async function sendPasswordChangedEmail(to: string, ip: string) {
  const when = new Date().toLocaleString('pt-BR', { timeZone: 'America/Recife' })
  return resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: [to],
    subject: 'Sua senha do painel foi alterada',
    html: `
      <p>A senha do painel administrativo da Linha Reta foi alterada em <strong>${escapeHtml(when)}</strong> (IP ${escapeHtml(ip)}).</p>
      <p>Todas as sessões abertas foram encerradas.</p>
      <p><strong>Não foi você?</strong> Peça uma nova redefinição agora em
      <a href="${SITE_URL}/admin/recuperar-senha">${SITE_URL}/admin/recuperar-senha</a> e avise a equipe técnica.</p>
    `,
  })
}
