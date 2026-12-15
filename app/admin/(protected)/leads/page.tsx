import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { Lead } from '@/types/database'
import LeadActions from './LeadActions'
import {
  LEAD_STATUSES, STATUS_CONFIG, SOURCE_LABEL, PAGE_SIZE,
  parseLeadFilters, buildLeadQuery, applyLeadFilters, leadWhatsappUrl, formatDateTime,
  followUpBadge, todayRecife, OPEN_STATUSES,
  type LeadStatus, type RawSearchParams,
} from './leadFilters'

export const metadata = { title: 'Leads — Admin' }
export const revalidate = 0

type LeadRow = Lead & { destinations: { name: string } | null }

const inputCls = 'w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-lr-ocean focus:ring-2 focus:ring-lr-ocean/30'
const labelCls = 'block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5'

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>
}) {
  const filters  = parseLeadFilters(await searchParams)
  const supabase = await createClient()
  const { status, q, destino, de, ate, retorno } = filters
  const baseFilters = { q, destino, de, ate, retorno }

  // Contadores por status (com os demais filtros aplicados) — só COUNT, sem baixar linhas.
  const countKeys: (LeadStatus | 'all')[] = ['all', ...LEAD_STATUSES]
  const [countResults, { data: destinations }, { count: pendingFollowUps }] = await Promise.all([
    Promise.all(countKeys.map(key => {
      let cq = applyLeadFilters(supabase.from('leads').select('id', { count: 'exact', head: true }), baseFilters)
      if (key !== 'all') cq = cq.eq('status', key)
      return cq
    })),
    supabase.from('destinations').select('id, name').order('name'),
    // Retornos vencidos/do dia — independe dos filtros (é um alerta de trabalho)
    supabase.from('leads').select('id', { count: 'exact', head: true })
      .lte('follow_up_at', todayRecife()).in('status', OPEN_STATUSES),
  ])
  const counts = Object.fromEntries(countKeys.map((k, i) => [k, countResults[i].count ?? 0])) as Record<LeadStatus | 'all', number>

  const total      = counts[status]
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page       = Math.min(filters.page, totalPages)
  const from       = (page - 1) * PAGE_SIZE

  let listQuery = applyLeadFilters(
    supabase.from('leads').select('*, destinations(name)').order('created_at', { ascending: false }),
    baseFilters,
  )
  if (status !== 'all') listQuery = listQuery.eq('status', status)
  const { data, error } = total > 0
    ? await listQuery.range(from, from + PAGE_SIZE - 1)
    : { data: [] as LeadRow[], error: null }
  const leads = (data ?? []) as LeadRow[]

  const hasFilters = Boolean(q || destino || de || ate || retorno)
  const current    = { status, q, destino, de, ate, retorno }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-lr-navy tracking-tight">Leads</h1>
          <p className="text-lr-ink-soft mt-1">
            {counts.all} {counts.all === 1 ? 'contato' : 'contatos'}{hasFilters ? ' com os filtros atuais' : ' recebidos'}
          </p>
        </div>
        <a
          href={`/admin/leads/export${buildLeadQuery(current)}`}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm self-start sm:self-auto"
          style={{ background: '#FFC247', color: '#003A5D' }}
        >
          ⬇️ Exportar CSV
        </a>
      </div>

      {/* Alerta de retornos pendentes */}
      {(pendingFollowUps ?? 0) > 0 && !retorno && (
        <Link
          href={`/admin/leads${buildLeadQuery({ retorno: true })}`}
          className="flex items-center justify-between gap-3 mb-4 px-4 py-3 rounded-2xl border-2 font-semibold text-sm text-lr-navy hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-lr-ocean"
          style={{ background: '#FF7A5915', borderColor: '#FF7A59' }}
        >
          <span>⏰ {pendingFollowUps} {pendingFollowUps === 1 ? 'lead precisa' : 'leads precisam'} de retorno hoje ou já {pendingFollowUps === 1 ? 'está atrasado' : 'estão atrasados'}</span>
          <span className="text-xs font-bold whitespace-nowrap">Ver lista →</span>
        </Link>
      )}
      {retorno && (
        <div className="flex items-center justify-between gap-3 mb-4 px-4 py-3 rounded-2xl bg-white border border-gray-100 text-sm text-lr-navy">
          <span>⏰ Mostrando só leads em aberto com retorno até hoje</span>
          <Link href={`/admin/leads${buildLeadQuery({ ...current, retorno: false })}`} className="text-xs font-bold text-lr-ocean hover:underline">
            Ver todos
          </Link>
        </div>
      )}

      {/* Contadores por status */}
      <nav aria-label="Filtrar por status" className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {[
          { key: 'all' as const, label: 'Todos', color: '#003A5D', bg: '#003A5D15' },
          ...LEAD_STATUSES.map(key => ({ key, ...STATUS_CONFIG[key] })),
        ].map(stat => {
          const active = status === stat.key
          return (
            <Link
              key={stat.key}
              href={`/admin/leads${buildLeadQuery({ ...current, status: stat.key })}`}
              aria-current={active ? 'page' : undefined}
              className="p-4 rounded-2xl border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lr-ocean"
              style={{
                background:  active ? stat.bg : 'white',
                borderColor: active ? stat.color : '#e5e7eb',
              }}
            >
              <div className="font-display font-extrabold text-2xl" style={{ color: stat.color }}>
                {counts[stat.key]}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
            </Link>
          )
        })}
      </nav>

      {/* Filtros */}
      <form method="get" className="bg-white rounded-2xl border border-gray-100 p-4 mb-4 grid gap-3 md:grid-cols-[2fr_1.5fr_1fr_1fr_auto] items-end">
        {status !== 'all' && <input type="hidden" name="status" value={status} />}
        {retorno && <input type="hidden" name="retorno" value="pendente" />}
        <div>
          <label htmlFor="leads-q" className={labelCls}>Busca</label>
          <input id="leads-q" name="q" type="search" defaultValue={q} maxLength={100}
            placeholder="Nome, email ou telefone" className={inputCls} />
        </div>
        <div>
          <label htmlFor="leads-destino" className={labelCls}>Destino</label>
          <select id="leads-destino" name="destino" defaultValue={destino} className={inputCls}>
            <option value="">Todos os destinos</option>
            {(destinations ?? []).map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="leads-de" className={labelCls}>De</label>
          <input id="leads-de" name="de" type="date" defaultValue={de} className={inputCls} />
        </div>
        <div>
          <label htmlFor="leads-ate" className={labelCls}>Até</label>
          <input id="leads-ate" name="ate" type="date" defaultValue={ate} className={inputCls} />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2.5 rounded-xl text-sm font-bold"
            style={{ background: '#003A5D', color: 'white' }}>
            Filtrar
          </button>
          {hasFilters && (
            <Link href={`/admin/leads${buildLeadQuery({ status })}`}
              className="px-4 py-2.5 rounded-xl text-sm font-bold border border-gray-200 text-gray-600 hover:bg-gray-50">
              Limpar
            </Link>
          )}
        </div>
      </form>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Não foi possível carregar os leads. Recarregue a página ou entre de novo no painel.
        </div>
      )}

      {/* Lista */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {!leads.length ? (
          <div className="p-16 text-center">
            <div className="text-4xl mb-3" aria-hidden="true">{hasFilters || status !== 'all' ? '🔍' : '📭'}</div>
            <div className="font-bold text-lr-navy mb-1">
              {hasFilters || status !== 'all' ? 'Nenhum lead com esses filtros' : 'Nenhum lead ainda'}
            </div>
            <div className="text-gray-400 text-sm">
              {hasFilters || status !== 'all'
                ? 'Tente outra busca, outro período ou limpe os filtros.'
                : 'Quando alguém preencher um formulário do site, o contato aparece aqui.'}
            </div>
            {(hasFilters || status !== 'all') && (
              <Link href="/admin/leads" className="inline-block mt-4 text-sm font-bold text-lr-ocean hover:underline">
                Ver todos os leads
              </Link>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {leads.map(lead => {
              const st    = STATUS_CONFIG[(lead.status ?? 'new') as LeadStatus] ?? STATUS_CONFIG.new
              const waUrl = leadWhatsappUrl(lead.name, lead.phone, lead.destinations?.name)
              const fu    = followUpBadge(lead.follow_up_at, lead.status)
              const mailUrl = `mailto:${encodeURIComponent(lead.email).replace(/%40/g, '@')}?subject=${encodeURIComponent('Sua viagem com a Linha Reta Turismo')}`

              return (
                <li key={lead.id} className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1 flex-wrap">
                        <span className="font-bold text-lr-navy">{lead.name}</span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold"
                          style={{ background: st.bg, color: '#003A5D' }}>
                          {st.label}
                        </span>
                        {lead.destinations?.name && (
                          <span className="text-xs text-gray-500">✈️ {lead.destinations.name}</span>
                        )}
                        {fu && (
                          <span
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold"
                            style={{
                              background: fu.tone === 'late' ? '#FF7A5925' : fu.tone === 'today' ? '#FFC24735' : '#00A7D815',
                              color: '#003A5D',
                            }}
                          >
                            ⏰ {fu.label}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mb-2">
                        <span className="break-all">✉️ {lead.email}</span>
                        {lead.phone && <span>📞 {lead.phone}</span>}
                        <span className="text-xs text-gray-400 self-center">
                          {(lead.source && SOURCE_LABEL[lead.source]) || lead.source || 'Origem desconhecida'} · {formatDateTime(lead.created_at)}
                        </span>
                      </div>

                      {lead.message && (
                        <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2 mb-2 whitespace-pre-line break-words">
                          &ldquo;{lead.message}&rdquo;
                        </p>
                      )}
                    </div>

                    {/* Contato rápido */}
                    <div className="flex items-center gap-2 shrink-0">
                      {waUrl ? (
                        <a href={waUrl} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all hover:brightness-105"
                          style={{ background: '#25D366', color: 'white' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.557 4.118 1.529 5.845L.057 23.571a.5.5 0 00.613.613l5.726-1.472A11.946 11.946 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.82 9.82 0 01-5.003-1.37l-.358-.214-3.713.955.972-3.606-.233-.371A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z"/></svg>
                          WhatsApp
                        </a>
                      ) : (
                        <span className="px-3 py-2 rounded-xl text-xs text-gray-400 border border-dashed border-gray-200"
                          title="Telefone ausente ou em formato inválido">
                          Sem WhatsApp
                        </span>
                      )}
                      <a href={mailUrl}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-gray-200 text-lr-navy hover:bg-gray-50">
                        ✉️ Email
                      </a>
                    </div>
                  </div>

                  <LeadActions lead={{ id: lead.id, name: lead.name, status: lead.status, admin_notes: lead.admin_notes, follow_up_at: lead.follow_up_at }} />
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Paginação */}
      {totalPages > 1 && (
        <nav aria-label="Paginação" className="flex items-center justify-between mt-4 text-sm">
          <span className="text-gray-500">
            {from + 1}–{Math.min(from + PAGE_SIZE, total)} de {total}
          </span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={`/admin/leads${buildLeadQuery({ ...current, page: page - 1 })}`}
                className="px-4 py-2 rounded-xl border border-gray-200 font-bold text-lr-navy hover:bg-gray-50">
                ← Anterior
              </Link>
            ) : <span className="px-4 py-2 rounded-xl border border-gray-100 text-gray-300">← Anterior</span>}
            <span className="px-3 py-2 text-gray-500">Página {page} de {totalPages}</span>
            {page < totalPages ? (
              <Link href={`/admin/leads${buildLeadQuery({ ...current, page: page + 1 })}`}
                className="px-4 py-2 rounded-xl border border-gray-200 font-bold text-lr-navy hover:bg-gray-50">
                Próxima →
              </Link>
            ) : <span className="px-4 py-2 rounded-xl border border-gray-100 text-gray-300">Próxima →</span>}
          </div>
        </nav>
      )}
    </div>
  )
}
