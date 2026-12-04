-- 005 — Slugs válidos (URL) em destinos e posts
-- Achado no build: post "TESTE" publicado com slug = URL do Google Imagens (433 chars),
-- e destinos com maiúscula/acento no slug.

-- post de teste: slug limpo e fora do ar
update public.posts
   set slug = 'teste', status = 'draft', published_at = null
 where id = 'fdccdbc0-3bf3-460e-a29a-c382ca326a50';

-- destinos: normaliza (URLs antigas redirecionam no next.config.js)
update public.destinations set slug = 'maceio-alagoas' where slug = 'Maceio-Alagoas';
update public.destinations set slug = 'joao-pessoa'    where slug = 'João-Pessoa';

alter table public.posts
  drop constraint if exists posts_slug_format,
  add constraint posts_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120);

alter table public.destinations
  drop constraint if exists destinations_slug_format,
  add constraint destinations_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120);
