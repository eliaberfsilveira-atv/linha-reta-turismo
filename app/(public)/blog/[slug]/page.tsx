import { createPublicClient } from '@/lib/supabase/public'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { formatDate, whatsappUrl } from '@/lib/utils'
import SchemaOrg from '@/components/public/SchemaOrg'

export const revalidate = 60

// Pré-gera as páginas existentes no build; novas são geradas na 1ª visita e cacheadas (ISR)
export async function generateStaticParams() {
  const { data } = await createPublicClient().from('posts').select('slug').eq('status', 'published')
  return (data ?? []).map(r => ({ slug: r.slug }))
}

// Escapa texto/atributo pra HTML. Todo valor vindo do JSON do Tiptap passa por aqui.
function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

// Só http(s)/mailto — bloqueia javascript:, data: etc.
function safeUrl(u: unknown): string {
  try {
    const url = new URL(String(u ?? ''), 'https://linharetaturismo.com.br')
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.toString() : '#'
  } catch {
    return '#'
  }
}

// Converte URL do YouTube no embed sem cookies; qualquer outra coisa é descartada.
function youtubeEmbed(u: unknown): string | null {
  try {
    const url = new URL(String(u ?? ''))
    let id = ''
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1)
    else if (/(^|\.)youtube(-nocookie)?\.com$/.test(url.hostname)) {
      id = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop() || ''
    }
    return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
  } catch {
    return null
  }
}

// Renderiza JSON do Tiptap para HTML sem dependência externa (@tiptap/html é incompatível — ver CLAUDE.md)
function tiptapToHTML(node: any): string {
  if (!node) return ''
  if (node.type === 'text') {
    let text = esc(node.text)
    if (node.marks) {
      for (const mark of node.marks) {
        if (mark.type === 'bold')      text = `<strong>${text}</strong>`
        if (mark.type === 'italic')    text = `<em>${text}</em>`
        if (mark.type === 'underline') text = `<u>${text}</u>`
        if (mark.type === 'highlight') text = `<mark>${text}</mark>`
        if (mark.type === 'link')      text = `<a href="${esc(safeUrl(mark.attrs?.href))}" target="_blank" rel="noopener noreferrer nofollow">${text}</a>`
      }
    }
    return text
  }
  const inner = (node.content || []).map(tiptapToHTML).join('')
  switch (node.type) {
    case 'doc':            return inner
    case 'paragraph':      return `<p>${inner || '&nbsp;'}</p>`
    case 'heading': {
      const lvl = [2, 3, 4].includes(Number(node.attrs?.level)) ? Number(node.attrs.level) : 2
      return `<h${lvl}>${inner}</h${lvl}>`
    }
    case 'youtube': {
      const src = youtubeEmbed(node.attrs?.src)
      return src
        ? `<div class="aspect-video my-6"><iframe src="${esc(src)}" class="w-full h-full rounded-xl" loading="lazy" allowfullscreen title="Vídeo"></iframe></div>`
        : ''
    }
    case 'bulletList':     return `<ul>${inner}</ul>`
    case 'orderedList':    return `<ol>${inner}</ol>`
    case 'listItem':       return `<li>${inner}</li>`
    case 'blockquote':     return `<blockquote>${inner}</blockquote>`
    case 'codeBlock':      return `<pre><code>${inner}</code></pre>`
    case 'hardBreak':      return `<br/>`
    case 'horizontalRule': return `<hr/>`
    case 'image':          return `<img src="${esc(safeUrl(node.attrs?.src))}" alt="${esc(node.attrs?.alt)}" loading="lazy" decoding="async" />`
    case 'table':          return `<table>${inner}</table>`
    case 'tableRow':       return `<tr>${inner}</tr>`
    case 'tableHeader':    return `<th>${inner}</th>`
    case 'tableCell':      return `<td>${inner}</td>`
    default:               return inner
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const supabase = createPublicClient()
  const { data } = await supabase.from('posts').select('title, meta_title, meta_description, og_image_url').eq('slug', slug).single()
  return {
    title:       data?.meta_title  || (data ? data.title : 'Post'),
    description: data?.meta_description || '',
    alternates:  { canonical: `/blog/${slug}` },
    openGraph:   data?.og_image_url ? { images: [{ url: data.og_image_url }] } : undefined,
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = createPublicClient()

  const { data: post } = await supabase
    .from('posts')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .single()

  if (!post) notFound()

  let contentHTML = ''
  if (post.content) {
    try {
      contentHTML = tiptapToHTML(post.content)
    } catch {
      contentHTML = ''
    }
  }

  return (
    <>
      <SchemaOrg type="blog" data={{ title: post.title, excerpt: post.excerpt, image: post.cover_image_url, publishedAt: post.published_at, slug: post.slug }} />
      <SchemaOrg type="breadcrumb" items={[{ name: 'Blog', path: '/blog' }, { name: post.title, path: `/blog/${post.slug}` }]} />
      <section className="pt-20">
        {post.cover_image_url && (
          <div className="relative h-[50vh] min-h-[320px] max-h-[500px]">
            <Image src={post.cover_image_url} alt={post.title} fill sizes="(max-width: 896px) 100vw, 896px" className="object-cover" priority />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          </div>
        )}
      </section>

      <article className="max-w-3xl mx-auto px-6 py-12">
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          {post.category && (
            <Link href={`/blog?categoria=${post.category}`}
              className="badge bg-lr-ocean/10 text-lr-ocean-deep text-xs capitalize">
              {post.category}
            </Link>
          )}
          {post.published_at && (
            <span className="text-sm text-gray-500">{formatDate(post.published_at)}</span>
          )}
          {post.reading_time_min && (
            <span className="text-sm text-gray-500">· {post.reading_time_min} min de leitura</span>
          )}
        </div>

        <h1 className="font-display font-extrabold text-4xl md:text-5xl text-lr-navy tracking-tight leading-tight mb-6">
          {post.title}
        </h1>

        {post.excerpt && (
          <p className="text-xl text-lr-ink-soft leading-relaxed mb-8 border-l-4 border-lr-ocean pl-4 font-serif italic">
            {post.excerpt}
          </p>
        )}

        {contentHTML ? (
          <div className="tiptap-content" dangerouslySetInnerHTML={{ __html: contentHTML }} />
        ) : (
          <p className="text-gray-500 text-center py-10">Conteúdo não disponível.</p>
        )}

        {(post.tags?.length ?? 0) > 0 && (
          <div className="flex flex-wrap gap-2 mt-10 pt-8 border-t border-gray-100">
            {post.tags!.map((tag: string) => (
              <span key={tag} className="px-3 py-1 rounded-full bg-lr-sand text-lr-ink-soft text-xs font-medium">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-12 p-8 rounded-2xl text-center" style={{ background: 'linear-gradient(135deg, #003A5D 0%, #00A7D8 100%)' }}>
          <h3 className="font-display font-extrabold text-2xl text-white mb-2">Pronto para esta aventura?</h3>
          <p className="text-white/70 mb-6">Fale com a equipe da Linha Reta e monte seu roteiro personalizado.</p>
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-bold text-sm"
            style={{ background: '#FFC247', color: '#003A5D' }}>
            Falar no WhatsApp
          </a>
        </div>

        <div className="mt-8">
          <Link href="/blog" className="text-lr-ocean-deep text-sm hover:underline">← Voltar ao blog</Link>
        </div>
      </article>
    </>
  )
}
