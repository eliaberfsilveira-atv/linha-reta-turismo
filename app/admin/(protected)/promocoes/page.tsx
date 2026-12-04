import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatPrice } from '@/lib/utils'
import type { Promotion } from '@/types/database'

export const metadata = { title: 'Promoções — Admin' }
export const revalidate = 0

type PromoRow = Promotion & { destinations: { name: string } | null }
type PromoState = 'active' | 'scheduled' | 'expired' | 'inactive'

const STATE_CONFIG: Record<PromoState, { label: string; color: string; bg: string }> = {
  active:    { label: 'Ativa',    color: '#2E8B57', bg: '#2E8B5720' },
  scheduled: { label: 'Agendada', color: '#00A7D8', bg: '#00A7D820' },
  expired:   { label: 'Expirada', color: '#FF7A59', bg: '#FF7A5920' },
  inactive:  { label: 'Inativa',  color: '#6b7280', bg: '#6b728020' },
}

// Mesma regra da leitura pública: is_active e (end_date nula ou futura); + início futuro = agendada.
function promoState(p: Promotion, now: number): PromoState {
  if (!p.is_active) return 'inactive'
  if (p.end_date && new Date(p.end_date).getTime() <= now) return 'expired'
  if (p.start_date && new Date(p.start_date).getTime() > now) return 'scheduled'
  return 'active'
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date(iso))
}

export default async function AdminPromocoesPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('promotions')
    .select('*, destinations(name)')
    .order('created_at', { ascending: false })

  const promotions = (data ?? []) as PromoRow[]
  const now = Date.now()
  const activeCount = promotions.filter(p => promoState(p, now) === 'active').length

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-lr-navy tracking-tight">Promoções</h1>
          <p className="text-lr-ink-soft mt-1">
            {promotions.length} {promotions.length === 1 ? 'promoção cadastrada' : 'promoções cadastradas'} · {activeCount} no ar
          </p>
        </div>
        <Link href="/admin/promocoes/nova"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm self-start sm:self-auto"
          style={{ background: '#FFC247', color: '#003A5D' }}>
          + Nova promoção
        </Link>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Não foi possível carregar as promoções. Recarregue a página ou entre de novo no painel.
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {!promotions.length ? (
          <div className="p-16 text-center">
            <div className="text-4xl mb-3" aria-hidden="true">🏷️</div>
            <div className="font-bold text-lr-navy mb-1">Nenhuma promoção ainda</div>
            <div className="text-gray-400 text-sm mb-4">Crie uma oferta com preço especial e período definido para um destino.</div>
            <Link href="/admin/promocoes/nova" className="text-sm font-bold text-lr-ocean hover:underline">
              Criar a primeira promoção
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50">
                  <th scope="col" className="text-left px-6 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wider">Promoção</th>
                  <th scope="col" className="text-left px-6 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wider">Preço</th>
                  <th scope="col" className="text-left px-6 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wider">Período</th>
                  <th scope="col" className="text-left px-6 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-4"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {promotions.map(p => {
                  const st  = STATE_CONFIG[promoState(p, now)]
                  const off = p.original_price && p.promotional_price && p.promotional_price < p.original_price
                    ? Math.round(((p.original_price - p.promotional_price) / p.original_price) * 100)
                    : null
                  return (
                    <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-lr-navy">{p.title}</span>
                          {p.badge_text && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider"
                              style={{ background: '#FF7A5920', color: '#003A5D' }}>
                              {p.badge_text}
                            </span>
                          )}
                        </div>
                        <div className="text-gray-400 text-xs mt-0.5">✈️ {p.destinations?.name ?? 'Sem destino'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {p.original_price != null && (
                          <div className="text-xs text-gray-400 line-through">{formatPrice(p.original_price)}</div>
                        )}
                        <div className="font-semibold text-lr-navy">
                          {p.promotional_price != null ? formatPrice(p.promotional_price) : '—'}
                          {off !== null && (
                            <span className="ml-1.5 text-xs font-bold text-lr-green">
                              {p.discount_type === 'fixed' && p.original_price && p.promotional_price
                                ? `-${formatPrice(p.original_price - p.promotional_price)}`
                                : `-${off}%`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                        {fmtDate(p.start_date)} → {p.end_date ? fmtDate(p.end_date) : 'sem fim'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold"
                          style={{ background: st.bg, color: '#003A5D', border: `1px solid ${st.color}` }}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link href={`/admin/promocoes/${p.id}`}
                          aria-label={`Editar promoção ${p.title}`}
                          className="text-lr-ocean font-semibold text-xs hover:underline">
                          Editar →
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
