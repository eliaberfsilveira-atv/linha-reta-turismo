'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'

type Props = {
  source?: 'contact_form' | 'destination_page' | 'blog'
  destinationId?: string
  destinationName?: string
  dark?: boolean
}

const inputCls = 'w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:border-lr-ocean focus:ring-2 focus:ring-lr-ocean/30 transition-colors'

// Formulário de orçamento → POST /api/leads (salva no painel em Leads).
export default function ContactForm({ source = 'contact_form', destinationId, destinationName, dark }: Props) {
  const [form, setForm]       = useState({ name: '', email: '', phone: '', message: '', website: '' })
  const [consent, setConsent] = useState(false)
  const [state, setState]     = useState<'idle' | 'sending' | 'ok'>('idle')
  const [error, setError]     = useState('')
  const okRef = useRef<HTMLDivElement>(null)

  useEffect(() => { if (state === 'ok') okRef.current?.focus() }, [state])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!consent) { setError('Marque a autorização para podermos responder seu contato.'); return }
    setState('sending')
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          message: form.message || (destinationName ? `Interesse no pacote ${destinationName}` : undefined),
          phone: form.phone || undefined,
          destination_id: destinationId,
          source,
        }),
      })
      if (res.ok) { setState('ok'); return }
      const data = await res.json().catch(() => ({}))
      const field = data?.details?.fieldErrors && Object.values(data.details.fieldErrors).flat()[0]
      setError((field as string) || data.error || 'Não foi possível enviar. Tente de novo.')
    } catch {
      setError('Sem conexão. Verifique sua internet e tente de novo.')
    }
    setState('idle')
  }

  if (state === 'ok') {
    return (
      <div ref={okRef} tabIndex={-1} role="status"
        className={`rounded-2xl p-8 text-center focus:outline-none ${dark ? 'bg-white/10 text-white' : 'bg-white text-lr-navy'}`}>
        <div className="font-display font-extrabold text-2xl mb-2">Recebemos seu pedido!</div>
        <p className={dark ? 'text-white/80' : 'text-lr-ink-soft'}>Em até 48 horas você recebe um orçamento personalizado. Se preferir, chame a gente no WhatsApp.</p>
      </div>
    )
  }

  const label = `block text-xs font-bold uppercase tracking-wider mb-1.5 ${dark ? 'text-white/80' : 'text-gray-600'}`
  const prefix = destinationId ? 'dest' : 'home'

  return (
    <form onSubmit={submit} noValidate className="space-y-4 text-left">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${prefix}-lead-name`} className={label}>Seu nome *</label>
          <input id={`${prefix}-lead-name`} required minLength={2} maxLength={100} autoComplete="name"
            value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputCls} />
        </div>
        <div>
          <label htmlFor={`${prefix}-lead-phone`} className={label}>WhatsApp</label>
          <input id={`${prefix}-lead-phone`} type="tel" maxLength={20} autoComplete="tel" placeholder="(81) 99999-9999"
            value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className={inputCls} />
        </div>
      </div>
      <div>
        <label htmlFor={`${prefix}-lead-email`} className={label}>Seu email *</label>
        <input id={`${prefix}-lead-email`} type="email" required maxLength={254} autoComplete="email"
          value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={inputCls} />
      </div>
      <div>
        <label htmlFor={`${prefix}-lead-msg`} className={label}>Como podemos ajudar?</label>
        <textarea id={`${prefix}-lead-msg`} rows={3} maxLength={2000}
          placeholder={destinationName ? `Ex.: 2 adultos e 1 criança, ${destinationName}, em julho` : 'Ex.: família de 4 pessoas, praia no Nordeste, em julho'}
          value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} className={inputCls} />
      </div>

      {/* honeypot: invisível pra pessoas, bots preenchem */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor={`${prefix}-lead-website`}>Site</label>
        <input id={`${prefix}-lead-website`} tabIndex={-1} autoComplete="off"
          value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} />
      </div>

      <label className={`flex items-start gap-3 cursor-pointer text-xs leading-relaxed ${dark ? 'text-white/80' : 'text-gray-600'}`}>
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-0.5 w-4 h-4 accent-lr-navy" />
        <span>
          Autorizo a Linha Reta Turismo a usar estes dados para responder meu pedido de orçamento.{' '}
          <Link href="/privacidade" className="underline" target="_blank">Política de privacidade</Link>.
        </span>
      </label>

      {error && <div role="alert" className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-2">{error}</div>}

      <button type="submit" disabled={state === 'sending'} className="w-full btn-primary justify-center py-4 text-base disabled:opacity-50">
        {state === 'sending' ? 'Enviando…' : 'Quero meu orçamento'}
      </button>
    </form>
  )
}
