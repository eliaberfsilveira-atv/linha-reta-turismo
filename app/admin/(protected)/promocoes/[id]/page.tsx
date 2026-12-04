import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PromotionForm from '@/components/admin/PromotionForm'

export const metadata = { title: 'Editar Promoção — Admin' }

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function EditPromocaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) notFound()

  const supabase = await createClient()
  const [{ data: promotion }, { data: destinations }] = await Promise.all([
    supabase.from('promotions').select('*').eq('id', id).maybeSingle(),
    supabase.from('destinations').select('id, name').order('name'),
  ])

  if (!promotion) notFound()

  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin/promocoes" className="text-gray-400 hover:text-lr-navy transition-colors text-sm">
          ← Promoções
        </Link>
        <span className="text-gray-300" aria-hidden="true">/</span>
        <h1 className="font-display font-extrabold text-3xl text-lr-navy tracking-tight">{promotion.title}</h1>
      </div>
      <PromotionForm mode="edit" promotion={promotion} destinations={destinations ?? []} />
    </div>
  )
}
