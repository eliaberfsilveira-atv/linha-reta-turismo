'use client'

import { createClient } from '@/lib/supabase/client'

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_SIDE = 1920
const BUCKET = 'media'
const PUBLIC_PREFIX = `/storage/v1/object/public/${BUCKET}/`

export function validateImage(file: File): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return 'Formato não aceito. Use JPG, PNG ou WebP.'
  if (file.size > MAX_IMAGE_BYTES) return `Imagem muito grande (${(file.size / 1024 / 1024).toFixed(1)}MB). O limite é 5MB.`
  return null
}

// Redimensiona pra no máximo 1920px no maior lado e converte pra WebP.
// Se o navegador não conseguir (ex.: canvas indisponível), sobe o arquivo original.
async function toWebp(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale  = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/webp', 0.82))
    if (blob && blob.type === 'image/webp') return blob
  } catch {}
  return file
}

/** Valida, otimiza e envia pro bucket `media`. Retorna a URL pública. Lança Error com mensagem pro usuário. */
export async function uploadImage(file: File, folder: 'destinations' | 'posts' | 'promotions'): Promise<string> {
  const invalid = validateImage(file)
  if (invalid) throw new Error(invalid)

  const blob = await toWebp(file)
  const ext  = blob.type === 'image/webp' ? 'webp' : file.type.split('/')[1]
  const path = `${folder}/${crypto.randomUUID()}.${ext}`

  const supabase = createClient()
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: '31536000', // nome é único (uuid), pode cachear pra sempre
    upsert: false,
  })
  if (error) {
    if (/row-level security|unauthorized|403/i.test(error.message)) throw new Error('Sem permissão para enviar imagens. Entre de novo no painel.')
    throw new Error('Falha no envio da imagem: ' + error.message)
  }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/** Remove do bucket uma imagem que foi enviada pelo painel (ignora URLs externas). */
export async function deleteUploadedImage(url: string): Promise<void> {
  const i = url.indexOf(PUBLIC_PREFIX)
  if (i < 0) return
  const path = decodeURIComponent(url.slice(i + PUBLIC_PREFIX.length).split('?')[0])
  if (!/^(destinations|posts|promotions)\//.test(path)) return // nunca apaga logo/vídeos do site
  await createClient().storage.from(BUCKET).remove([path])
}
