'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LEAD_STATUSES, STATUS_CONFIG, todayRecife, type LeadStatus } from './leadFilters'

type Props = {
  lead: {
    id: string
    name: string
    status: string | null
    admin_notes: string | null
    follow_up_at: string | null
  }
}

function dbErrorMessage(err: { code?: string; message: string }): string {
  if (err.code === '42501') return 'Sem permissão. Entre de novo no painel.'
  return `Não foi possível salvar: ${err.message}`
}

export default function LeadActions({ lead }: Props) {
  const router   = useRouter()
  const supabase = createClient()

  const [status, setStatus]       = useState<string>(lead.status ?? 'new')
  const [notesOpen, setNotesOpen] = useState(false)
  const [notes, setNotes]         = useState(lead.admin_notes ?? '')
  const [followUp, setFollowUp]   = useState(lead.follow_up_at ?? '')
  const [busy, setBusy]           = useState<null | 'status' | 'notes' | 'delete' | 'followup'>(null)
  const [error, setError]         = useState('')
  const [saved, setSaved]         = useState(false)

  const notesId = `lead-notes-${lead.id}`

  async function updateStatus(next: LeadStatus) {
    if (next === status || busy) return
    const previous = status
    setStatus(next) // otimista
    setBusy('status'); setError('')
    const { data, error: err } = await supabase.from('leads').update({ status: next }).eq('id', lead.id).select('id')
    setBusy(null)
    if (err || !data?.length) {
      setStatus(previous)
      setError(err ? dbErrorMessage(err) : 'Sem permissão para alterar este lead.')
      return
    }
    router.refresh()
  }

  async function saveFollowUp(next: string) {
    if (busy) return
    const previous = followUp
    setFollowUp(next) // otimista
    setBusy('followup'); setError('')
    const { data, error: err } = await supabase.from('leads').update({ follow_up_at: next || null }).eq('id', lead.id).select('id')
    setBusy(null)
    if (err || !data?.length) {
      setFollowUp(previous)
      setError(err ? dbErrorMessage(err) : 'Sem permissão para alterar este lead.')
      return
    }
    router.refresh()
  }

  async function saveNotes() {
    setBusy('notes'); setError(''); setSaved(false)
    const value = notes.trim() ? notes.trim().slice(0, 5000) : null
    const { data, error: err } = await supabase.from('leads').update({ admin_notes: value }).eq('id', lead.id).select('id')
    setBusy(null)
    if (err || !data?.length) {
      setError(err ? dbErrorMessage(err) : 'Sem permissão para alterar este lead.')
      return
    }
    setSaved(true)
    router.refresh()
  }

  async function handleDelete() {
    if (!confirm(`Excluir o lead "${lead.name}"? Isso não pode ser desfeito.`)) return
    setBusy('delete'); setError('')
    const { data, error: err } = await supabase.from('leads').delete().eq('id', lead.id).select('id')
    if (err || !data?.length) {
      setBusy(null)
      setError(err ? dbErrorMessage(err) : 'Não foi possível excluir (sem permissão ou lead já removido).')
      return
    }
    router.refresh()
  }

  return (
    <div className="mt-3 pt-3 border-t border-gray-50">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-1" id={`lead-status-label-${lead.id}`}>
          Status
        </span>
        <div role="group" aria-labelledby={`lead-status-label-${lead.id}`} className="flex flex-wrap gap-1.5">
          {LEAD_STATUSES.map(value => {
            const opt    = STATUS_CONFIG[value]
            const active = status === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                disabled={busy !== null}
                onClick={() => updateStatus(value)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all hover:opacity-80 disabled:cursor-wait focus:outline-none focus-visible:ring-2 focus-visible:ring-lr-ocean"
                style={{
                  background: active ? opt.color + '35' : opt.color + '12',
                  color:      '#003A5D',
                  border:     active ? `1.5px solid ${opt.color}` : '1.5px solid transparent',
                }}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        <div className="flex gap-2 ml-auto">
          <button
            type="button"
            onClick={() => { setNotesOpen(o => !o); setSaved(false) }}
            aria-expanded={notesOpen}
            aria-controls={notesId}
            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 text-lr-navy hover:bg-gray-50"
          >
            📝 {lead.admin_notes ? 'Ver notas' : 'Adicionar nota'}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy !== null}
            aria-label={`Excluir lead ${lead.name}`}
            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-100 text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {busy === 'delete' ? 'Excluindo...' : '🗑️'}
          </button>
        </div>
      </div>

      {/* Lembrete de retorno */}
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <label htmlFor={`lead-fu-${lead.id}`} className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-1">
          Retornar em
        </label>
        <input
          id={`lead-fu-${lead.id}`}
          type="date"
          value={followUp}
          min={todayRecife()}
          disabled={busy !== null}
          onChange={e => saveFollowUp(e.target.value)}
          className="border border-gray-200 rounded-lg px-2 py-1 text-xs text-lr-navy focus:outline-none focus:border-lr-ocean focus:ring-2 focus:ring-lr-ocean/30"
        />
        {[{ label: 'Amanhã', days: 1 }, { label: '+3 dias', days: 3 }, { label: '+1 semana', days: 7 }].map(opt => (
          <button
            key={opt.days}
            type="button"
            disabled={busy !== null}
            onClick={() => saveFollowUp(todayRecife(opt.days))}
            className="px-2.5 py-1 rounded-lg text-xs font-bold border border-gray-200 text-lr-navy hover:bg-gray-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-lr-ocean"
          >
            {opt.label}
          </button>
        ))}
        {followUp && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => saveFollowUp('')}
            aria-label="Remover lembrete de retorno"
            className="px-2 py-1 rounded-lg text-xs text-gray-500 hover:text-red-600 disabled:opacity-50"
          >
            ✕ limpar
          </button>
        )}
      </div>

      {!notesOpen && lead.admin_notes && (
        <p className="mt-2 text-xs text-lr-navy bg-lr-sky/30 rounded-lg px-3 py-1.5 whitespace-pre-line break-words">
          📝 {lead.admin_notes}
        </p>
      )}

      {notesOpen && (
        <div className="mt-3">
          <label htmlFor={notesId} className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
            Notas internas (só a equipe vê)
          </label>
          <textarea
            id={notesId}
            rows={3}
            maxLength={5000}
            value={notes}
            onChange={e => { setNotes(e.target.value); setSaved(false) }}
            placeholder="Ex.: prefere viajar em julho, 2 adultos e 1 criança..."
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm resize-y focus:outline-none focus:border-lr-ocean focus:ring-2 focus:ring-lr-ocean/30"
          />
          <div className="flex items-center gap-3 mt-2">
            <button
              type="button"
              onClick={saveNotes}
              disabled={busy !== null}
              className="px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
              style={{ background: '#FFC247', color: '#003A5D' }}
            >
              {busy === 'notes' ? 'Salvando...' : 'Salvar nota'}
            </button>
            {saved && <span role="status" className="text-xs text-lr-green font-semibold">Nota salva ✓</span>}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}
