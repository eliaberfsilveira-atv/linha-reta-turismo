-- 006 — Consolida RLS (advisors: multiple_permissive_policies + is_admin exposto a anon)
-- * Leitura pública fica só para o role anon.
-- * Admin: uma policy de SELECT (público OU admin) + INSERT/UPDATE/DELETE, todas TO authenticated.
-- * is_admin() deixa de ser executável por anon (só é usada em policies de authenticated).
-- * (select is_admin()) → avaliada uma vez por query (initplan), não por linha.

do $$
declare
  t   text;
  pub text;
begin
  foreach t in array array['destinations','posts','promotions','testimonials'] loop
    pub := case t
      when 'destinations' then $q$status <> 'inactive'$q$
      when 'posts'        then $q$status = 'published'$q$
      when 'promotions'   then $q$is_active = true and (end_date is null or end_date > now())$q$
      when 'testimonials' then $q$is_published = true$q$
    end;

    execute format('drop policy if exists admin_full_%1$s on public.%1$I', t);
    execute format('drop policy if exists %1$s_public_read on public.%1$I', t);

    execute format('create policy %1$s_anon_read on public.%1$I for select to anon using (%2$s)', t, pub);
    execute format('create policy %1$s_auth_read on public.%1$I for select to authenticated using ((%2$s) or (select public.is_admin()))', t, pub);
    execute format('create policy %1$s_admin_insert on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy %1$s_admin_update on public.%1$I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy %1$s_admin_delete on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- Policies de admin em tabelas privadas: restringe a authenticated
alter policy admin_full_leads       on public.leads           to authenticated;
alter policy admin_update_leads     on public.leads           to authenticated;
alter policy admin_delete_leads     on public.leads           to authenticated;
alter policy admin_full_subscribers on public.subscribers     to authenticated;
alter policy admin_full_campaigns   on public.email_campaigns to authenticated;

revoke execute on function public.is_admin() from public, anon;
grant  execute on function public.is_admin() to authenticated, service_role;
