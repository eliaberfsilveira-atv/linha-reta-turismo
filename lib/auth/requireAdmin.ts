import 'server-only'
import { createClient } from '@/lib/supabase/server'

// Retorna o usuário somente se ele estiver logado E cadastrado em public.admins.
// "Estar logado" não basta: o Supabase Auth pode ter cadastro público.
export async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: ok, error } = await supabase.rpc('is_admin')
  if (error || ok !== true) return null
  return user
}
