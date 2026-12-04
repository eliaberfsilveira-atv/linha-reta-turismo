-- 004 — Menor privilégio (auditoria vibe-security, domínio C)
-- RLS continua sendo a regra; isto tira privilégios que os papéis nunca precisam,
-- pra que um erro futuro numa policy não vire escrita aberta.

-- anon: só leitura nas tabelas públicas, nada nas privadas
revoke insert, update, delete, truncate, references, trigger
  on public.destinations, public.posts, public.promotions, public.testimonials from anon;
revoke all on public.leads, public.subscribers, public.email_campaigns, public.admins, public.rate_limits from anon;

-- authenticated (admin): sem truncate/trigger/references; admins e rate_limits fora do alcance
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke insert, update, delete on public.admins from authenticated;
revoke all on public.rate_limits from authenticated;

-- policy de leitura do próprio registro de admin com auth.uid() avaliado uma vez
drop policy if exists admins_read_own on public.admins;
create policy admins_read_own on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- Storage: bucket público já serve /object/public/... sem policy de SELECT.
-- A policy pública só permitia LISTAR todos os arquivos; listagem fica restrita ao admin.
drop policy if exists "public read 1ps738_0" on storage.objects;
drop policy if exists media_admin_select on storage.objects;
create policy media_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
