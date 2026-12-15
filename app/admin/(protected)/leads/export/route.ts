import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import type { Lead } from '@/types/database'
import {
  STATUS_CONFIG, SOURCE_LABEL, parseLeadFilters, applyLeadFilters, formatDateTime,
  type LeadStatus, type RawSearchParams,
} from '../leadFilters'

export const dynamic = 'force-dynamic'

const CHUNK    = 1000   // limite padrão de linhas por requisição do PostgREST
const MAX_ROWS = 50000  // trava de segurança

type LeadRow = Lead & { destinations: { name: string } | null }

// Escapa uma célula para CSV com ';' (Excel pt-BR) e neutraliza CSV/formula injection.
function csvCell(value: string | null | undefined): string {
  let v = value ?? ''
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`
  return `"${v.replace(/"/g, '""')}"`
}

export async function GET(request: NextRequest) {
  const user = await requireAdmin()
  if (!user) return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })

  const sp: RawSearchParams = {}
  request.nextUrl.searchParams.forEach((v, k) => { if (!(k in sp)) sp[k] = v })
  const { status, q, destino, de, ate, retorno } = parseLeadFilters(sp)

  const supabase = await createClient()
  const rows: LeadRow[] = []

  for (let from = 0; from < MAX_ROWS; from += CHUNK) {
    let query = applyLeadFilters(
      supabase.from('leads').select('*, destinations(name)').order('created_at', { ascending: false }).order('id'),
      { q, destino, de, ate, retorno },
    )
    if (status !== 'all') query = query.eq('status', status)
    const { data, error } = await query.range(from, from + CHUNK - 1)
    if (error) return NextResponse.json({ error: 'Falha ao exportar leads' }, { status: 500 })
    rows.push(...((data ?? []) as LeadRow[]))
    if (!data || data.length < CHUNK) break
  }

  const header = ['Data', 'Nome', 'Email', 'Telefone', 'Destino', 'Origem', 'Status', 'Retornar em', 'Mensagem', 'Notas']
  const lines = [
    header.map(csvCell).join(';'),
    ...rows.map(l => [
      formatDateTime(l.created_at),
      l.name,
      l.email,
      l.phone,
      l.destinations?.name ?? '',
      (l.source && SOURCE_LABEL[l.source]) || l.source || '',
      STATUS_CONFIG[(l.status ?? 'new') as LeadStatus]?.label ?? l.status ?? '',
      l.follow_up_at ? l.follow_up_at.split('-').reverse().join('/') : '',
      l.message,
      l.admin_notes,
    ].map(csvCell).join(';')),
  ]

  const csv   = '﻿' + lines.join('\r\n') + '\r\n'
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date())

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type':        'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="leads-${today}.csv"`,
      'Cache-Control':       'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
