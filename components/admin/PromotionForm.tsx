'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Promotion } from '@/types/database'

type Props = {
  mode: 'create' | 'edit'
  promotion?: Promotion
  destinations: { id: string; name: string }[]
}

const TZ_OFFSET = '-03:00' // Recife

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-lr-ocean focus:ring-2 focus:ring-lr-ocean/30 transition-colors'

// Fora do componente de propósito: se ficasse dentro, cada tecla recriaria o campo e o input perderia o foco.
function Field({ id, label, help, children }: { id: string; label: string; help?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{label}</label>
      {children}
      {help && <p id={`${id}-help`} className="text-xs text-gray-400 mt-1">{help}</p>}
    </div>
  )
}

function dbErrorMessage(err: { code?: string; message: string }): string {
  if (err.code === '42501') return 'Sem permissão. Entre de novo no painel.'
  if (err.code === '23503') return 'Destino inválido ou removido. Escolha outro destino.'
  if (err.code === '23514') return 'Algum valor não é aceito pelo banco (verifique o tipo de desconto).'
  if (err.code === '22P02') return 'Algum campo tem formato inválido.'
  return err.message
}

// timestamptz -> 'YYYY-MM-DD' no fuso de Recife (para <input type="date">)
function toDateInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(d)
}

function parsePrice(s: string): number | null {
  const t = s.trim().replace(/\s/g, '')
  if (!t) return null
  // aceita "1.299,90", "1299,90" e "1299.90"
  const normalized = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  const n = Number(normalized)
  return Number.isFinite(n) ? n : NaN
}

export default function PromotionForm({ mode, promotion, destinations }: Props) {
  const router   = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)

  const [form, setForm] = useState({
    title:             promotion?.title ?? '',
    description:       promotion?.description ?? '',
    destination_id:    promotion?.destination_id ?? '',
    discount_type:     promotion?.discount_type ?? 'percentage',
    original_price:    promotion?.original_price?.toString().replace('.', ',') ?? '',
    promotional_price: promotion?.promotional_price?.toString().replace('.', ',') ?? '',
    badge_text:        promotion?.badge_text ?? 'OFERTA',
    is_active:         promotion?.is_active ?? true,
    start_date:        toDateInput(promotion?.start_date) || (mode === 'create' ? toDateInput(new Date().toISOString()) : ''),
    end_date:          toDateInput(promotion?.end_date),
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm(f => ({ ...f, [k]: v }))
    setSuccess(false)
  }

  const original = parsePrice(form.original_price)
  const promo    = parsePrice(form.promotional_price)
  const discount = original && promo !== null && !isNaN(original) && !isNaN(promo) && promo < original
    ? Math.round(((original - promo) / original) * 100)
    : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(''); setSuccess(false)

    const title = form.title.trim()
    if (!title) { setError('Informe o título da promoção.'); return }
    if (!form.destination_id) { setError('Escolha o destino da promoção.'); return }
    if (original === null) { setError('Informe o preço original.'); return }
    if (promo === null) { setError('Informe o preço promocional.'); return }
    if (isNaN(original) || original <= 0) { setError('Preço original inválido.'); return }
    if (isNaN(promo) || promo <= 0) { setError('Preço promocional inválido.'); return }
    if (promo >= original) { setError('O preço promocional precisa ser menor que o preço original.'); return }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setError('A data de fim não pode ser anterior à data de início.'); return
    }

    const payload = {
      title,
      description:       form.description.trim() || null,
      destination_id:    form.destination_id,
      discount_type:     form.discount_type === 'fixed' ? 'fixed' : 'percentage',
      original_price:    Math.round(original * 100) / 100,
      promotional_price: Math.round(promo * 100) / 100,
      badge_text:        form.badge_text.trim().slice(0, 30) || null,
      is_active:         form.is_active,
      start_date:        form.start_date ? `${form.start_date}T00:00:00${TZ_OFFSET}` : new Date().toISOString(),
      end_date:          form.end_date ? `${form.end_date}T23:59:59${TZ_OFFSET}` : null,
    }

    setLoading(true)
    const { data, error: err } = mode === 'create'
      ? await supabase.from('promotions').insert(payload).select('id')
      : await supabase.from('promotions').update(payload).eq('id', promotion!.id).select('id')
    setLoading(false)

    if (err) { setError(dbErrorMessage(err)); return }
    if (!data?.length) { setError('Nada foi salvo (sem permissão ou promoção removida). Entre de novo no painel.'); return }

    if (mode === 'create') {
      router.push('/admin/promocoes')
      router.refresh()
    } else {
      setSuccess(true)
      router.refresh()
    }
  }

  async function handleDelete() {
    if (!promotion) return
    if (!confirm(`Excluir a promoção "${promotion.title}"? Isso não pode ser desfeito.`)) return
    setLoading(true); setError('')
    const { data, error: err } = await supabase.from('promotions').delete().eq('id', promotion.id).select('id')
    if (err || !data?.length) {
      setLoading(false)
      setError(err ? dbErrorMessage(err) : 'Não foi possível excluir (sem permissão ou promoção já removida).')
      return
    }
    router.push('/admin/promocoes')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 max-w-3xl">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
        <h2 className="font-display font-extrabold text-lg text-lr-navy">Dados da promoção</h2>

        <Field id="promo-title" label="Título *">
          <input id="promo-title" required maxLength={120} value={form.title}
            onChange={e => set('title', e.target.value)}
            placeholder="Ex.: Porto de Galinhas — férias de julho" className={inputCls} />
        </Field>

        <Field id="promo-description" label="Descrição">
          <textarea id="promo-description" rows={3} maxLength={1000} value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="O que está incluso, condições, para quem é..." className={`${inputCls} resize-y`} />
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          <Field id="promo-destination" label="Destino *">
            <select id="promo-destination" required value={form.destination_id}
              onChange={e => set('destination_id', e.target.value)} className={inputCls}>
              <option value="">Selecione...</option>
              {destinations.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </Field>

          <Field id="promo-badge" label="Selo (badge)" help="Texto curto exibido sobre o card. Ex.: OFERTA, ÚLTIMAS VAGAS.">
            <input id="promo-badge" maxLength={30} value={form.badge_text}
              onChange={e => set('badge_text', e.target.value)}
              aria-describedby="promo-badge-help" className={inputCls} />
          </Field>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
        <h2 className="font-display font-extrabold text-lg text-lr-navy">Preço</h2>

        <Field id="promo-discount-type" label="Tipo de desconto" help="Como o desconto é apresentado: em % ou em R$ economizados.">
          <select id="promo-discount-type" value={form.discount_type}
            onChange={e => set('discount_type', e.target.value)}
            aria-describedby="promo-discount-type-help" className={inputCls}>
            <option value="percentage">Percentual (%)</option>
            <option value="fixed">Valor fixo (R$)</option>
          </select>
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          <Field id="promo-original" label="Preço original (R$) *">
            <input id="promo-original" inputMode="decimal" required value={form.original_price}
              onChange={e => set('original_price', e.target.value)}
              placeholder="2.490,00" className={inputCls} />
          </Field>
          <Field id="promo-price" label="Preço promocional (R$) *">
            <input id="promo-price" inputMode="decimal" required value={form.promotional_price}
              onChange={e => set('promotional_price', e.target.value)}
              placeholder="1.990,00" className={inputCls} />
          </Field>
        </div>

        {discount !== null && original !== null && promo !== null && (
          <p className="text-sm text-lr-navy" aria-live="polite">
            Desconto: <strong>{discount}%</strong> (economia de{' '}
            <strong>{(original - promo).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong>)
          </p>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
        <h2 className="font-display font-extrabold text-lg text-lr-navy">Período e publicação</h2>

        <div className="grid gap-5 md:grid-cols-2">
          <Field id="promo-start" label="Início" help="Vazio = começa agora.">
            <input id="promo-start" type="date" value={form.start_date}
              onChange={e => set('start_date', e.target.value)}
              aria-describedby="promo-start-help" className={inputCls} />
          </Field>
          <Field id="promo-end" label="Fim" help="Vazio = sem data para acabar. Vale até 23:59 do dia.">
            <input id="promo-end" type="date" value={form.end_date} min={form.start_date || undefined}
              onChange={e => set('end_date', e.target.value)}
              aria-describedby="promo-end-help" className={inputCls} />
          </Field>
        </div>

        <label htmlFor="promo-active" className="flex items-center gap-3 cursor-pointer select-none">
          <input id="promo-active" type="checkbox" checked={form.is_active}
            onChange={e => set('is_active', e.target.checked)}
            className="w-5 h-5 rounded accent-lr-ocean" />
          <span className="text-sm text-lr-navy font-semibold">Promoção ativa (visível no site dentro do período)</span>
        </label>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">Promoção salva ✓</div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={loading}
          className="px-6 py-3 rounded-xl font-bold text-sm disabled:opacity-50"
          style={{ background: '#FFC247', color: '#003A5D' }}>
          {loading ? 'Salvando...' : mode === 'create' ? 'Criar promoção' : 'Salvar alterações'}
        </button>
        <button type="button" onClick={() => router.push('/admin/promocoes')}
          className="px-6 py-3 rounded-xl font-bold text-sm border border-gray-200 text-gray-600 hover:bg-gray-50">
          Cancelar
        </button>
        {mode === 'edit' && (
          <button type="button" onClick={handleDelete} disabled={loading}
            className="ml-auto px-6 py-3 rounded-xl font-bold text-sm border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50">
            Excluir promoção
          </button>
        )}
      </div>
    </form>
  )
}
