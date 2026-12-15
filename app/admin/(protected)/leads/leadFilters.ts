// Filtros da tela de leads — compartilhados entre a página e a exportação CSV.
// Arquivo puro (sem imports de servidor) para poder ser usado também em client components.

export const LEAD_STATUSES = ['new', 'contacted', 'converted', 'lost'] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const STATUS_CONFIG: Record<LeadStatus, { label: string; color: string; bg: string }> = {
  new:       { label: 'Novo',       color: '#FFC247', bg: '#FFC24720' },
  contacted: { label: 'Contactado', color: '#00A7D8', bg: '#00A7D820' },
  converted: { label: 'Convertido', color: '#2E8B57', bg: '#2E8B5720' },
  lost:      { label: 'Perdido',    color: '#FF7A59', bg: '#FF7A5920' },
}

export const SOURCE_LABEL: Record<string, string> = {
  contact_form:     'Formulário',
  destination_page: 'Página de destino',
  blog:             'Blog',
  capture_page:     'Página de captura',
}

export const PAGE_SIZE = 25
const TZ_OFFSET = '-03:00' // Recife (sem horário de verão)

export type LeadFilters = {
  status: LeadStatus | 'all'
  q: string        // busca já sanitizada
  destino: string  // uuid ou ''
  de: string       // YYYY-MM-DD ou ''
  ate: string      // YYYY-MM-DD ou ''
  retorno: boolean // só leads em aberto com retorno marcado até hoje
  page: number
}

export type RawSearchParams = Record<string, string | string[] | undefined>

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? ''
}

// Remove caracteres que têm significado na sintaxe de filtro do PostgREST (.or()),
// evitando injeção de filtro pela busca.
export function sanitizeSearch(s: string): string {
  return s.replace(/[,()*%\\"]/g, ' ').trim().slice(0, 100)
}

function validDate(s: string): string {
  if (!DATE_RE.test(s)) return ''
  const d = new Date(`${s}T12:00:00${TZ_OFFSET}`)
  return isNaN(d.getTime()) ? '' : s
}

export function parseLeadFilters(sp: RawSearchParams): LeadFilters {
  const status = first(sp.status)
  const destino = first(sp.destino)
  const page = parseInt(first(sp.page), 10)
  return {
    status:  (LEAD_STATUSES as readonly string[]).includes(status) ? (status as LeadStatus) : 'all',
    q:       sanitizeSearch(first(sp.q)),
    destino: UUID_RE.test(destino) ? destino : '',
    de:      validDate(first(sp.de)),
    ate:     validDate(first(sp.ate)),
    retorno: first(sp.retorno) === 'pendente',
    page:    Number.isFinite(page) && page > 0 ? Math.min(page, 100000) : 1,
  }
}

// Monta a query string preservando os filtros (sem os vazios/padrão).
export function buildLeadQuery(f: Partial<LeadFilters>): string {
  const p = new URLSearchParams()
  if (f.status && f.status !== 'all') p.set('status', f.status)
  if (f.q) p.set('q', f.q)
  if (f.destino) p.set('destino', f.destino)
  if (f.de) p.set('de', f.de)
  if (f.ate) p.set('ate', f.ate)
  if (f.retorno) p.set('retorno', 'pendente')
  if (f.page && f.page > 1) p.set('page', String(f.page))
  const s = p.toString()
  return s ? `?${s}` : ''
}

function nextDay(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

// Interface mínima do query builder do supabase-js usada pelos filtros.
interface Filterable<T> {
  eq(column: string, value: string): T
  or(filters: string): T
  gte(column: string, value: string): T
  lt(column: string, value: string): T
  lte(column: string, value: string): T
  in(column: string, values: readonly string[]): T
}

// Aplica busca, destino e período (o status é aplicado à parte, porque os
// contadores por status reaproveitam os demais filtros).
export function applyLeadFilters<T extends Filterable<T>>(
  query: T,
  f: Omit<LeadFilters, 'status' | 'page' | 'retorno'> & { retorno?: boolean },
): T {
  let q = query
  if (f.retorno) q = q.lte('follow_up_at', todayRecife()).in('status', OPEN_STATUSES)
  if (f.q) q = q.or(`name.ilike.*${f.q}*,email.ilike.*${f.q}*,phone.ilike.*${f.q}*`)
  if (f.destino) q = q.eq('destination_id', f.destino)
  if (f.de) q = q.gte('created_at', `${f.de}T00:00:00${TZ_OFFSET}`)
  if (f.ate) q = q.lt('created_at', `${nextDay(f.ate)}T00:00:00${TZ_OFFSET}`)
  return q
}

// Leads que ainda pedem ação comercial
export const OPEN_STATUSES = ['new', 'contacted'] as const

/** Data de hoje em Recife no formato YYYY-MM-DD */
export function todayRecife(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(d)
}

/** Selo do lembrete de retorno: atrasado / hoje / data futura */
export function followUpBadge(date: string | null, status: string | null): { label: string; tone: 'late' | 'today' | 'future' } | null {
  if (!date || !(OPEN_STATUSES as readonly string[]).includes(status ?? 'new')) return null
  const today = todayRecife()
  if (date < today)  return { label: 'Retorno atrasado', tone: 'late' }
  if (date === today) return { label: 'Retornar hoje', tone: 'today' }
  const [, m, d] = date.split('-')
  return { label: `Retornar ${d}/${m}`, tone: 'future' }
}

// Normaliza telefone para o wa.me: só dígitos, com DDI 55 quando faltar.
export function whatsappDigits(phone: string | null | undefined): string | null {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '').replace(/^0+/, '')
  if (digits.length === 10 || digits.length === 11) return `55${digits}`
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) return digits
  return null
}

export function leadWhatsappUrl(name: string, phone: string | null | undefined, destination?: string | null): string | null {
  const digits = whatsappDigits(phone)
  if (!digits) return null
  const firstName = name.trim().split(/\s+/)[0] || ''
  const msg = destination
    ? `Olá ${firstName}! Aqui é da Linha Reta Turismo. Recebemos seu interesse em ${destination} pelo site — posso te ajudar a montar a viagem?`
    : `Olá ${firstName}! Aqui é da Linha Reta Turismo, recebemos seu contato pelo site.`
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Recife',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso))
}
