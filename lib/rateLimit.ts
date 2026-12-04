import 'server-only'
import type { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'anon'
  )
}

// Rate limit via função Postgres public.check_rate_limit (migration 003).
// Grátis e consistente entre instâncias serverless. Se o banco falhar, deixa passar
// (falha aberta) para não derrubar o formulário — o erro fica no log.
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const supabase = await createAdminClient()
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_key: key, p_max: max, p_window_seconds: windowSeconds,
    })
    if (error) {
      console.error('rate limit indisponível:', error.code)
      return true
    }
    return data === true
  } catch {
    return true
  }
}
