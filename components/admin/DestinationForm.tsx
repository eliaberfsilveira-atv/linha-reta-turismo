'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { slugify } from '@/lib/utils'
import type { Destination } from '@/types/database'
import { createClient } from '@/lib/supabase/client'
import { ImageUpload, GalleryUpload } from '@/components/admin/ImageUpload'

type Props = {
  destination?: Destination
  mode: 'create' | 'edit'
}

const CATEGORIES = [
  { value: 'nordeste',      label: 'Nordeste' },
  { value: 'nacional',      label: 'Brasil' },
  { value: 'internacional', label: 'Internacional' },
  { value: 'cruzeiro',      label: 'Cruzeiro' },
]
const STATUSES = [
  { value: 'active',    label: 'Ativo' },
  { value: 'promotion', label: 'Em promoção' },
  { value: 'inactive',  label: 'Inativo (oculto no site)' },
]

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-lr-ocean focus:ring-2 focus:ring-lr-ocean/30 transition-colors'

// Fora do componente de propósito: se ficasse dentro, cada tecla recriaria o campo e o input perderia o foco.
function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function dbErrorMessage(err: { code?: string; message: string }): string {
  if (err.code === '23505') return 'Já existe um destino com esse endereço (slug). Mude o slug.'
  if (err.code === '23514') return 'Slug inválido: use só letras minúsculas, números e hífen.'
  if (err.code === '42501') return 'Sem permissão. Entre de novo no painel.'
  return err.message
}

export default function DestinationForm({ destination, mode }: Props) {
  const router   = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)

  const [form, setForm] = useState({
    name:               destination?.name              || '',
    slug:               destination?.slug              || '',
    short_description:  destination?.short_description || '',
    long_description:   destination?.long_description  || '',
    category:           destination?.category          || 'nordeste',
    cover_image_url:    destination?.cover_image_url   || '',
    gallery_urls:       destination?.gallery_urls      || [],
    base_price:         destination?.base_price?.toString()      || '',
    promotion_price:    destination?.promotion_price?.toString() || '',
    promotion_end_date: destination?.promotion_end_date?.slice(0, 10) || '',
    duration_days:      destination?.duration_days?.toString()   || '',
    whatsapp_message:   destination?.whatsapp_message  || '',
    status:             destination?.status            || 'active',
    sort_order:         destination?.sort_order?.toString()      || '0',
    includes:           destination?.includes?.join('\n')        || '',
    highlights:         destination?.highlights?.join('\n')      || '',
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm(f => ({ ...f, [k]: v }))

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const name = e.target.value
    setForm(f => ({ ...f, name, slug: mode === 'create' ? slugify(name) : f.slug }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const slug = slugify(form.slug || form.name)
    if (!slug) { setError('Informe o nome do destino.'); return }
    const base  = form.base_price      ? Number(form.base_price)      : null
    const promo = form.promotion_price ? Number(form.promotion_price) : null
    if (base !== null && (isNaN(base) || base < 0))   { setError('Preço base inválido.'); return }
    if (promo !== null && (isNaN(promo) || promo < 0)) { setError('Preço promocional inválido.'); return }
    if (base !== null && promo !== null && promo >= base) { setError('O preço promocional precisa ser menor que o preço base.'); return }
    if (form.status === 'promotion' && promo === null) { setError('Para status "Em promoção", informe o preço promocional.'); return }

    setLoading(true)
    const payload = {
      name:               form.name.trim(),
      slug,
      short_description:  form.short_description.trim() || null,
      long_description:   form.long_description.trim()  || null,
      category:           form.category,
      cover_image_url:    form.cover_image_url || null,
      gallery_urls:       form.gallery_urls,
      base_price:         base,
      promotion_price:    promo,
      promotion_end_date: form.promotion_end_date || null,
      duration_days:      form.duration_days ? parseInt(form.duration_days) : null,
      whatsapp_message:   form.whatsapp_message.trim() || null,
      status:             form.status,
      sort_order:         parseInt(form.sort_order) || 0,
      includes:           form.includes.split('\n').map(s => s.trim()).filter(Boolean),
      highlights:         form.highlights.split('\n').map(s => s.trim()).filter(Boolean),
    }

    const { error: err } = mode === 'create'
      ? await supabase.from('destinations').insert(payload)
      : await supabase.from('destinations').update(payload).eq('id', destination!.id)

    if (err) { setError(dbErrorMessage(err)); setLoading(false); return }

    setSuccess(true)
    router.refresh()
    setTimeout(() => router.push('/admin/destinos'), 700)
  }

  async function handleDelete() {
    if (!confirm(`Excluir o destino "${destination!.name}"? Isso não pode ser desfeito.`)) return
    setLoading(true)
    const { error: err } = await supabase.from('destinations').delete().eq('id', destination!.id)
    if (err) { setError(dbErrorMessage(err)); setLoading(false); return }
    router.push('/admin/destinos')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">

      {/* Informações básicas */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-lr-navy">Informações básicas</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field id="dest-name" label="Nome do destino *">
            <input id="dest-name" required maxLength={120} value={form.name} onChange={handleNameChange} className={inputCls} placeholder="Porto de Galinhas" />
          </Field>
          <Field id="dest-slug" label="Endereço no site (slug)">
            <input id="dest-slug" value={form.slug} onChange={e => set('slug', e.target.value)} onBlur={e => set('slug', slugify(e.target.value))}
              className={inputCls} placeholder="porto-de-galinhas" />
            <p className="text-xs text-gray-400 mt-1">linharetaturismo.com.br/destinos/{slugify(form.slug || form.name) || '…'}</p>
          </Field>
        </div>

        <Field id="dest-short" label="Descrição curta (aparece nos cards)">
          <input id="dest-short" maxLength={200} value={form.short_description} onChange={e => set('short_description', e.target.value)} className={inputCls} placeholder="Piscinas naturais e águas cristalinas" />
        </Field>

        <Field id="dest-long" label="Descrição completa">
          <textarea id="dest-long" rows={5} value={form.long_description} onChange={e => set('long_description', e.target.value)} className={inputCls} placeholder="Texto completo da página do destino" />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field id="dest-cat" label="Categoria">
            <select id="dest-cat" value={form.category} onChange={e => set('category', e.target.value)} className={inputCls}>
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </Field>
          <Field id="dest-days" label="Duração (dias)">
            <input id="dest-days" type="number" min={1} max={60} value={form.duration_days} onChange={e => set('duration_days', e.target.value)} className={inputCls} placeholder="5" />
          </Field>
          <Field id="dest-order" label="Ordem de exibição">
            <input id="dest-order" type="number" min={0} value={form.sort_order} onChange={e => set('sort_order', e.target.value)} className={inputCls} placeholder="1" />
          </Field>
        </div>
      </div>

      {/* Imagens */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
        <h2 className="font-display font-bold text-lg text-lr-navy">Imagens</h2>
        <ImageUpload id="dest-cover" label="Imagem de capa" folder="destinations"
          value={form.cover_image_url} onChange={url => set('cover_image_url', url)} />
        <GalleryUpload id="dest-gallery" label="Galeria" folder="destinations"
          value={form.gallery_urls} onChange={urls => set('gallery_urls', urls)} />
      </div>

      {/* Preços */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-lr-navy">Preços</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field id="dest-base" label="Preço base (R$)">
            <input id="dest-base" type="number" step="0.01" min={0} value={form.base_price} onChange={e => set('base_price', e.target.value)} className={inputCls} placeholder="1890.00" />
          </Field>
          <Field id="dest-promo" label="Preço promocional (R$)">
            <input id="dest-promo" type="number" step="0.01" min={0} value={form.promotion_price} onChange={e => set('promotion_price', e.target.value)} className={inputCls} placeholder="1590.00" />
          </Field>
          <Field id="dest-promo-end" label="Fim da promoção">
            <input id="dest-promo-end" type="date" value={form.promotion_end_date} onChange={e => set('promotion_end_date', e.target.value)} className={inputCls} />
          </Field>
        </div>
      </div>

      {/* Detalhes */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-lr-navy">Detalhes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field id="dest-includes" label="O que está incluído (1 por linha)">
            <textarea id="dest-includes" rows={5} value={form.includes} onChange={e => set('includes', e.target.value)} className={inputCls} placeholder={'Hospedagem com café da manhã\nPasseio de jangada\nTransfer'} />
          </Field>
          <Field id="dest-highlights" label="Destaques (1 por linha)">
            <textarea id="dest-highlights" rows={5} value={form.highlights} onChange={e => set('highlights', e.target.value)} className={inputCls} placeholder={'Piscinas naturais\nMergulho com snorkel\nGastronomia local'} />
          </Field>
        </div>
        <Field id="dest-wa" label="Mensagem pronta do WhatsApp">
          <input id="dest-wa" maxLength={300} value={form.whatsapp_message} onChange={e => set('whatsapp_message', e.target.value)} className={inputCls} placeholder="Olá! Tenho interesse no pacote Porto de Galinhas..." />
        </Field>
      </div>

      {/* Status */}
      <fieldset className="bg-white rounded-2xl border border-gray-100 p-6">
        <legend className="font-display font-bold text-lg text-lr-navy mb-4 float-left w-full">Status</legend>
        <div className="flex flex-wrap gap-3 clear-both">
          {STATUSES.map(s => (
            <button key={s.value} type="button" aria-pressed={form.status === s.value}
              onClick={() => set('status', s.value)}
              className="px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all"
              style={{
                borderColor: form.status === s.value ? '#003A5D' : '#e5e7eb',
                background:  form.status === s.value ? '#003A5D' : 'transparent',
                color:       form.status === s.value ? 'white'   : '#4b5563',
              }}>
              {s.label}
            </button>
          ))}
        </div>
      </fieldset>

      {error   && <div role="alert" className="p-4 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}
      {success && <div role="status" className="p-4 rounded-xl bg-green-50 text-green-700 text-sm font-bold">Salvo! O site público atualiza em até 1 minuto.</div>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {mode === 'edit' && (
          <button type="button" onClick={handleDelete} disabled={loading}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50">
            Excluir destino
          </button>
        )}
        <div className="flex gap-3 ml-auto">
          <button type="button" onClick={() => router.push('/admin/destinos')}
            className="px-5 py-2.5 rounded-xl text-sm font-bold border border-gray-200 hover:bg-gray-50 transition-colors">
            Cancelar
          </button>
          <button type="submit" disabled={loading}
            className="px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
            style={{ background: '#FFC247', color: '#003A5D' }}>
            {loading ? 'Salvando...' : mode === 'create' ? 'Criar destino' : 'Salvar alterações'}
          </button>
        </div>
      </div>
    </form>
  )
}
