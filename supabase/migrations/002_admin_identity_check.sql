-- Corrige RLS: policies "admin" checavam só auth.role() = 'authenticated'
-- (verdadeiro pra QUALQUER usuário logado no projeto Supabase, não só o dono do site).
-- Troca por checagem de identidade real via tabela public.admins.

create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create policy "admins_read_own" on public.admins
  for select using (user_id = auth.uid());

-- semeia com o único usuário existente hoje (contato@linharetaturismo.com.br)
insert into public.admins (user_id)
values ('839e7613-d654-4d1b-93a7-c73d42714943')
on conflict (user_id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admin_full_destinations" on public.destinations;
create policy "admin_full_destinations" on public.destinations
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_full_posts" on public.posts;
create policy "admin_full_posts" on public.posts
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_full_leads" on public.leads;
create policy "admin_full_leads" on public.leads
  for select using (public.is_admin());

drop policy if exists "admin_update_leads" on public.leads;
create policy "admin_update_leads" on public.leads
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_full_subscribers" on public.subscribers;
create policy "admin_full_subscribers" on public.subscribers
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_full_campaigns" on public.email_campaigns;
create policy "admin_full_campaigns" on public.email_campaigns
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_full_promotions" on public.promotions;
create policy "admin_full_promotions" on public.promotions
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_full_testimonials" on public.testimonials;
create policy "admin_full_testimonials" on public.testimonials
  for all using (public.is_admin()) with check (public.is_admin());

-- fix menor achado no mesmo pacote: search_path mutável na trigger function
alter function public.handle_updated_at() set search_path = public;
