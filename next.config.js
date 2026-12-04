/** @type {import('next').NextConfig} */

const SUPABASE_HOST = 'dibikpzfbcaedlmsocji.supabase.co'

// CSP só em produção (o dev server do Next precisa de eval/websocket próprios).
// 'unsafe-inline' em script-src é exigido pelos scripts inline de hidratação do App Router
// sem nonce; o resto fica fechado (sem eval, sem frames de terceiros além do YouTube do blog).
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  `img-src 'self' data: blob: https://${SUPABASE_HOST} https://images.unsplash.com`,
  `media-src 'self' blob: https://${SUPABASE_HOST}`,
  `connect-src 'self' https://${SUPABASE_HOST} wss://${SUPABASE_HOST}`,
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ')

const securityHeaders = [
  { key: 'X-Frame-Options',           value: 'DENY' },
  { key: 'X-Content-Type-Options',    value: 'nosniff' },
  { key: 'Referrer-Policy',           value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy',        value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: csp }] : []),
]

const nextConfig = {
  poweredByHeader: false,
  images: {
    // Só o storage do NOSSO projeto — '*.supabase.co' deixava o otimizador servir imagem de qualquer projeto.
    remotePatterns: [
      { protocol: 'https', hostname: SUPABASE_HOST, pathname: '/storage/v1/object/public/**' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 dias — imagens trocam de URL ao reenviar
  },
  serverExternalPackages: ['@anthropic-ai/sdk'],
  // Slugs antigos (com maiúscula/acento) normalizados na migration 005
  async redirects() {
    return [
      { source: '/destinos/Maceio-Alagoas',   destination: '/destinos/maceio-alagoas', permanent: true },
      { source: '/destinos/Jo%C3%A3o-Pessoa', destination: '/destinos/joao-pessoa',    permanent: true },
      { source: '/destinos/João-Pessoa',      destination: '/destinos/joao-pessoa',    permanent: true },
    ]
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

module.exports = nextConfig
