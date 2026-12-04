import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

// Cliente só-leitura para páginas públicas (anon key, sem sessão).
// NÃO usa cookies() — assim as páginas podem ser estáticas/ISR (revalidate)
// em vez de renderizadas a cada visita.
export function createPublicClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}
