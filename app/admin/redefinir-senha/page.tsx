'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import AuthShell from '@/components/admin/AuthShell'

const inputCls = 'w-full px-4 py-3 rounded-xl text-sm bg-white/[0.06] border border-white/[0.12] text-white outline-none focus:border-lr-ocean/60 focus:ring-2 focus:ring-lr-ocean/50'
const MIN = 12

function rules(p: string) {
  return [
    { ok: p.length >= MIN,                 label: `Pelo menos ${MIN} caracteres` },
    { ok: /[a-zA-Z]/.test(p) && /\d/.test(p), label: 'Letras e números' },
    { ok: !/^(.)\1+$/.test(p) && p.length > 0, label: 'Não pode ser um caractere repetido' },
  ]
}

export default function RedefinirSenhaPage() {
  const supabase = createClient()
  const [token, setToken]       = useState<string | null | undefined>(undefined) // undefined = lendo URL
  const [verified, setVerified] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  // Lê o token uma vez e tira da barra de endereço (não fica no histórico nem em prints)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const t = params.get('token_hash')
    setToken(t && params.get('type') === 'recovery' ? t : null)
    window.history.replaceState(null, '', window.location.pathname)
  }, [])

  const checks = rules(password)
  const valid  = checks.every(c => c.ok) && password === confirm && password.length <= 72

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid || !token) return
    setLoading(true); setError('')

    // 1) Valida o link (uso único). Só acontece no envio — abrir o link não consome o token.
    if (!verified) {
      const { error: vErr } = await supabase.auth.verifyOtp({ token_hash: token, type: 'recovery' })
      if (vErr) {
        setLoading(false)
        setError('Este link é inválido, expirou ou já foi usado. Peça um novo.')
        setToken(null)
        return
      }
      setVerified(true)
    }

    // 2) Troca a senha
    const { error: uErr } = await supabase.auth.updateUser({ password })
    if (uErr) {
      setLoading(false)
      setError(/different/i.test(uErr.message)
        ? 'A nova senha precisa ser diferente da atual.'
        : /weak|short|length/i.test(uErr.message)
          ? `Senha fraca. Use pelo menos ${MIN} caracteres, com letras e números.`
          : 'Não foi possível salvar a senha. Tente novamente.')
      return
    }

    // 3) Avisa o dono por email e encerra TODAS as sessões (inclusive esta)
    await fetch('/api/auth/password-changed', { method: 'POST' }).catch(() => null)
    await supabase.auth.signOut({ scope: 'global' })
    window.location.replace('/admin/login?senha=alterada')
  }

  if (token === undefined) return <AuthShell title="Redefinir senha"><p className="text-sm text-white/60 text-center">Carregando...</p></AuthShell>

  if (token === null && !verified) {
    return (
      <AuthShell title="Link inválido" subtitle={error || 'Este link é inválido, expirou ou já foi usado.'}>
        <Link href="/admin/recuperar-senha"
          className="block w-full text-center py-3.5 rounded-xl font-display font-bold text-sm"
          style={{ background: 'linear-gradient(135deg, #FFC247 0%, #FFB020 100%)', color: '#003A5D' }}>
          Pedir novo link
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Criar nova senha" subtitle="Depois de salvar, todas as sessões abertas serão encerradas e você entra de novo com a senha nova.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="new-pass" className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">Nova senha</label>
          <input id="new-pass" type="password" required autoComplete="new-password" maxLength={72}
            value={password} onChange={e => setPassword(e.target.value)} className={inputCls} aria-describedby="pass-rules" />
        </div>
        <ul id="pass-rules" className="space-y-1">
          {checks.map(c => (
            <li key={c.label} className={`text-xs ${c.ok ? 'text-lr-green' : 'text-white/50'}`}>{c.ok ? '✓' : '•'} {c.label}</li>
          ))}
        </ul>
        <div>
          <label htmlFor="confirm-pass" className="block text-xs font-bold text-white/50 uppercase tracking-widest mb-2">Repita a senha</label>
          <input id="confirm-pass" type="password" required autoComplete="new-password" maxLength={72}
            value={confirm} onChange={e => setConfirm(e.target.value)} className={inputCls} />
          {confirm && confirm !== password && <p className="text-xs text-lr-coral mt-1">As senhas não conferem.</p>}
        </div>
        {error && <p role="alert" className="text-xs text-lr-coral">⚠️ {error}</p>}
        <button type="submit" disabled={!valid || loading}
          className="w-full py-3.5 rounded-xl font-display font-bold text-sm disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #FFC247 0%, #FFB020 100%)', color: '#003A5D' }}>
          {loading ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>
    </AuthShell>
  )
}
