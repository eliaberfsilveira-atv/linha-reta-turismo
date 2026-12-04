# Auditoria de segurança — Linha Reta Turismo

Data: 2026-12-04 · Método: checklist vibe-security (3 domínios: secrets/deps, código, banco ao vivo) · Site: https://www.linharetaturismo.com.br · Supabase `dibikpzfbcaedlmsocji`

## Veredito: GO COM RESSALVAS

Nenhum CRÍTICO aberto no código/banco. Ressalvas dependem de ação no painel do Supabase (abaixo).

| Critério de liberação | Status |
|---|---|
| Nenhuma chave secreta exposta | ✅ (bundle, git, histórico: só anon key) |
| RLS e autorização testadas | ✅ (anon sem acesso a leads/subscribers/campanhas; insert/upload anônimo → 401/400) |
| Isolamento entre usuários | ✅ admin único via `public.admins` + `is_admin()` |
| Rotas sensíveis protegidas | ✅ `requireAdmin()` em campanhas, IA, painel e export CSV (403 sem login) |
| Dependências revisadas | ⚠️ 3 restantes em runtime (zod 3 → exige migração pro 4; postcss build-time) |
| Pendências críticas resolvidas | ⚠️ cadastro público do Supabase Auth ainda ligado (só o painel desliga) |

## Corrigido (commits e062dcf, c5cd2d4, migrations 003–005)

| Item | Sev. | Correção |
|---|---|---|
| Rotas admin checavam só "logado" + cadastro público aberto | CRÍTICO | `lib/auth/requireAdmin.ts` (public.admins) |
| Upload anônimo no bucket `media`, sem limite | CRÍTICO | policies só admin; 10MB; MIME imagem/vídeo |
| Insert direto em leads/subscribers pela anon key | ALTO | policies públicas removidas; grants reduzidos |
| Sem rate limit em /api/leads e /api/subscribe | ALTO | `check_rate_limit` no Postgres + honeypot |
| XSS armazenado no blog (href/src/alt) | ALTO | escape + allowlist de esquema; YouTube nocookie |
| Next 16.3.0 com advisories (RCE/SSRF imagem) | ALTO | 16.5.0; allowlist de imagem só do nosso projeto |
| Sem headers de segurança | MÉDIO | CSP, XFO, nosniff, Referrer/Permissions, HSTS preload |
| Busca de leads com injeção de filtro PostgREST | MÉDIO | sanitização |
| Link de descadastro 404 (LGPD) | MÉDIO | `/unsubscribe` + link via API |
| Logs com PII | BAIXO | só código/mensagem do erro |

## Pendências (responsável: dono do projeto)

1. **Supabase → Authentication → Sign In / Providers → Email: desligar "Allow new users to sign up".** Conferir: `GET /auth/v1/settings` → `"disable_signup": true`.
2. **Authentication → Password security: ligar "Leaked password protection"**, mínimo 12 caracteres.
3. **Backups:** plano free não tem backup acessível — avaliar Pro antes de ter leads reais.
4. **zod 3 → 4** (DoS com coleções gigantes; mitigado com `.max()` nos schemas).
5. **CSP com nonce** (hoje `'unsafe-inline'` em script-src, exigido pelo App Router sem nonce).
6. **Repositório público no GitHub** — avaliar tornar privado.
7. `reverse-engineer-anything` não rodou: MCP `rea` não conectou (timeout).

> Este checklist é uma base prática, não auditoria completa nem garantia. Com volume de dados pessoais crescendo, recomenda-se revisão profissional.
