-- 007 — Lembrete de retorno nos leads (funil simples no admin)
alter table public.leads add column if not exists follow_up_at date;

-- Índice parcial: só leads em aberto com retorno marcado (lista "Retornos pendentes")
create index if not exists idx_leads_follow_up_open
  on public.leads (follow_up_at)
  where follow_up_at is not null and status in ('new', 'contacted');
