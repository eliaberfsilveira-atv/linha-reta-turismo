'use client'

import { useState } from 'react'
import Link from 'next/link'
import AuthShell from '@/components/admin/AuthShell'

const inputCls = 'w-full px-4 py-3 rounded-xl text-sm bg-white/[0.06] border border-white/[0.12] text-white outline-none focus:border-lr-ocean/60 focus:ring-2 focus:ring-lr-ocean/50'

export default function RecuperarSenhaPage() {
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone]       = useState('')
  const [error, setError]     = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setLoading(false)
    if (!res || !res.ok) { setError(data?.error || 'Não foi possível enviar agora. Tente de novo.'); return }
    setDone(data.message)
  }

  return (
    <AuthShell title="Esqueci minha senha" subtitle="Informe o email de acesso ao painel. Enviaremos um link para criar uma nova senha.">
      {done ? (
        <div className="space-y-4">
          <p role="status" className="text-sm text-white/80 bg-white/[0.06] rounded-xl px-4 py-3 leading-relaxed">{done}</p>
          <p className="text-xs text-white/50">Não chegou? Confira a caixa de spam. O link vale por 1 hora.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="rec-email" className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">Email</label>
            <input id="rec-email" type="email" required autoComplete="email" value={email}
              onChange={e => setEmail(e.target.value)} className={inputCls} placeholder="contato@linharetaturismo.com.br" />
          </div>
          {error && <p role="alert" className="text-xs text-lr-coral">⚠️ {error}</p>}
          <button type="submit" disabled={loading}
            className="w-full py-3.5 rounded-xl font-display font-bold text-sm disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #FFC247 0%, #FFB020 100%)', color: '#003A5D' }}>
            {loading ? 'Enviando...' : 'Enviar link'}
          </button>
        </form>
      )}
      <div className="text-center mt-6">
        <Link href="/admin/login" className="text-xs text-white/60 hover:text-white underline">← Voltar para o login</Link>
      </div>
    </AuthShell>
  )
}
