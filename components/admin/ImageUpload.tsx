'use client'

import { useRef, useState } from 'react'
import { uploadImage, IMAGE_TYPES } from '@/lib/uploadImage'

type Folder = 'destinations' | 'posts' | 'promotions'
const ACCEPT = IMAGE_TYPES.join(',')

// ── Imagem única (capa) ────────────────────────────────────────────
export function ImageUpload({
  id, label, value, onChange, folder, help,
}: {
  id: string
  label: string
  value: string
  onChange: (url: string) => void
  folder: Folder
  help?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy]   = useState(false)
  const [error, setError] = useState('')

  async function handleFile(file: File | undefined) {
    if (!file) return
    setBusy(true); setError('')
    try {
      onChange(await uploadImage(file, folder))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha no envio')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <span id={`${id}-label`} className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{label}</span>
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        <div className="relative w-full sm:w-56 aspect-video rounded-xl overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0">
          {value
            ? <img src={value} alt="" className="w-full h-full object-cover" />
            : <span className="text-xs text-gray-400">Sem imagem</span>}
          {busy && <div className="absolute inset-0 bg-white/70 flex items-center justify-center text-xs font-bold text-lr-navy">Enviando…</div>}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
              aria-describedby={`${id}-label`}
              className="px-4 py-2 rounded-xl text-sm font-bold border-2 border-lr-navy text-lr-navy hover:bg-lr-navy/5 disabled:opacity-50">
              {value ? 'Trocar imagem' : 'Enviar imagem'}
            </button>
            {value && (
              <button type="button" onClick={() => onChange('')} disabled={busy}
                className="px-4 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">
                Remover
              </button>
            )}
          </div>
          <p className="text-xs text-gray-400">{help || 'JPG, PNG ou WebP até 5MB. Otimizada automaticamente.'}</p>
          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        </div>
      </div>
      <input ref={inputRef} id={id} type="file" accept={ACCEPT} className="hidden"
        onChange={e => handleFile(e.target.files?.[0])} />
    </div>
  )
}

// ── Galeria (várias imagens, reordenar, remover) ───────────────────
export function GalleryUpload({
  id, label, value, onChange, folder, max = 12,
}: {
  id: string
  label: string
  value: string[]
  onChange: (urls: string[]) => void
  folder: Folder
  max?: number
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy]   = useState(0)
  const [error, setError] = useState('')

  async function handleFiles(list: FileList | null) {
    if (!list?.length) return
    setError('')
    const files = Array.from(list).slice(0, Math.max(0, max - value.length))
    if (files.length < list.length) setError(`Limite de ${max} fotos na galeria.`)
    setBusy(files.length)
    const added: string[] = []
    const fails: string[] = []
    for (const f of files) {
      try { added.push(await uploadImage(f, folder)) }
      catch (e) { fails.push(`${f.name}: ${e instanceof Error ? e.message : 'falhou'}`) }
      setBusy(b => b - 1)
    }
    if (added.length) onChange([...value, ...added])
    if (fails.length) setError(fails.join(' · '))
    if (inputRef.current) inputRef.current.value = ''
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  return (
    <div>
      <span className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{label} ({value.length}/{max})</span>
      <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {value.map((url, i) => (
          <li key={url} className="relative aspect-[4/3] rounded-xl overflow-hidden bg-gray-100 border border-gray-200 group">
            <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 p-1.5 bg-gradient-to-t from-black/60 to-transparent">
              <div className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para a esquerda`}
                  className="w-7 h-7 rounded-lg bg-white/90 text-lr-navy text-sm font-bold disabled:opacity-30">←</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`Mover foto ${i + 1} para a direita`}
                  className="w-7 h-7 rounded-lg bg-white/90 text-lr-navy text-sm font-bold disabled:opacity-30">→</button>
              </div>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`Remover foto ${i + 1}`}
                className="w-7 h-7 rounded-lg bg-red-600 text-white text-sm font-bold">×</button>
            </div>
          </li>
        ))}
        {value.length < max && (
          <li>
            <button type="button" onClick={() => inputRef.current?.click()} disabled={busy > 0}
              className="w-full aspect-[4/3] rounded-xl border-2 border-dashed border-gray-300 text-gray-500 text-sm font-bold hover:border-lr-ocean hover:text-lr-ocean disabled:opacity-60">
              {busy > 0 ? `Enviando ${busy}…` : '+ Adicionar fotos'}
            </button>
          </li>
        )}
      </ul>
      <p className="text-xs text-gray-400 mt-2">JPG, PNG ou WebP até 5MB cada. Pode selecionar várias de uma vez.</p>
      {error && <p role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
      <input ref={inputRef} id={id} type="file" accept={ACCEPT} multiple className="hidden"
        onChange={e => handleFiles(e.target.files)} />
    </div>
  )
}
