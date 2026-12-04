import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import PromotionForm from '@/components/admin/PromotionForm'

export const metadata = { title: 'Nova Promoção — Admin' }

export default async function NovaPromocaoPage() {
  const supabase = await createClient()
  const { data: destinations } = await supabase
    .from('destinations')
    .select('id, name')
    .order('name')

  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin/promocoes" className="text-gray-400 hover:text-lr-navy transition-colors text-sm">
          ← Promoções
        </Link>
        <span className="text-gray-300" aria-hidden="true">/</span>
        <h1 className="font-display font-extrabold text-3xl text-lr-navy tracking-tight">Nova promoção</h1>
      </div>
      <PromotionForm mode="create" destinations={destinations ?? []} />
    </div>
  )
}
