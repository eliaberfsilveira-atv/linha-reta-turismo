-- 003 — Endurecimento de segurança + suporte às funções do admin
-- (auditoria vibe-security, 2026-12)

-- ── Storage: só o admin envia/edita/apaga arquivos no bucket "media" ──
-- Antes: INSERT liberado pro papel public (inclui anônimo), sem limite de tipo/tamanho,
-- e sem policy de DELETE (admin não conseguia remover imagens).
drop policy if exists "admin upload 1ps738_0" on storage.objects;
drop policy if exists "media_admin_insert" on storage.objects;
drop policy if exists "media_admin_update" on storage.objects;
drop policy if exists "media_admin_delete" on storage.objects;

create policy "media_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
create policy "media_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());
create policy "media_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- Imagens até 5MB são validadas no front; o bucket aceita até 10MB por causa dos vídeos do hero.
update storage.buckets
   set file_size_limit    = 10485760,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm']
 where id = 'media';

-- ── Rate limit simples no Postgres (grátis, funciona entre instâncias serverless) ──
create table if not exists public.rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  hits         integer not null default 0
);
alter table public.rate_limits enable row level security;
-- sem policies: só service_role / funções security definer acessam

create or replace function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;

  -- limpeza oportunista de chaves antigas
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_max;
end;
$$;
revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- ── Leads: admin pode excluir (LGPD) ──
drop policy if exists "admin_delete_leads" on public.leads;
create policy "admin_delete_leads" on public.leads for delete using (public.is_admin());

-- ── Inserção pública só via API (service_role com rate limit + validação) ──
drop policy if exists "leads_public_insert" on public.leads;
drop policy if exists "subscribers_public_insert" on public.subscribers;

-- ── Índices pras listas do admin e páginas públicas ──
create index if not exists idx_leads_status_created   on public.leads (status, created_at desc);
create index if not exists idx_leads_created          on public.leads (created_at desc);
create index if not exists idx_leads_destination_id   on public.leads (destination_id);
create index if not exists idx_promotions_destination on public.promotions (destination_id);
create index if not exists idx_destinations_status    on public.destinations (status, sort_order);
create index if not exists idx_posts_status_published on public.posts (status, published_at desc);
create index if not exists idx_subscribers_subscribed on public.subscribers (is_subscribed, subscribed_at desc);
