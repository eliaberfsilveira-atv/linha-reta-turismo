// Componente de Schema.org para SEO estruturado
// Uso: <SchemaOrg type="destination" data={destination} />

type DestinationSchemaProps = {
  type: 'destination'
  data: {
    name: string
    description?: string | null
    image?: string | null
    price?: number | null
    slug: string
  }
}

type BlogSchemaProps = {
  type: 'blog'
  data: {
    title: string
    excerpt?: string | null
    image?: string | null
    publishedAt?: string | null
    slug: string
  }
}

type OrganizationSchemaProps = {
  type: 'organization'
}

type BreadcrumbSchemaProps = {
  type: 'breadcrumb'
  items: { name: string; path: string }[]
}

type Props = DestinationSchemaProps | BlogSchemaProps | OrganizationSchemaProps | BreadcrumbSchemaProps

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.linharetaturismo.com.br'

export default function SchemaOrg(props: Props) {
  let schema: Record<string, any> = {}

  if (props.type === 'breadcrumb') {
    schema = {
      '@context': 'https://schema.org',
      '@type':    'BreadcrumbList',
      itemListElement: [{ name: 'Início', path: '/' }, ...props.items].map((it, i) => ({
        '@type':  'ListItem',
        position: i + 1,
        name:     it.name,
        item:     `${SITE_URL}${it.path === '/' ? '' : it.path}`,
      })),
    }
  }

  if (props.type === 'organization') {
    schema = {
      '@context':   'https://schema.org',
      '@type':      'TravelAgency',
      '@id':        `${SITE_URL}/#agencia`,
      name:         'Linha Reta Turismo',
      slogan:       'Do sonho ao destino, sem desvio.',
      url:          SITE_URL,
      logo:         `${SITE_URL}/icon-512.png`,
      image:        `${SITE_URL}/og-image.jpg`,
      telephone:    '+55-81-98539-6158',
      email:        'contato@linharetaturismo.com.br',
      areaServed:   { '@type': 'Country', name: 'Brasil' },
      description:  'Agência de viagens especializada em destinos brasileiros, especialmente no Nordeste.',
      address: {
        '@type':           'PostalAddress',
        addressLocality:   'Recife',
        addressRegion:     'PE',
        addressCountry:    'BR',
      },
      contactPoint: {
        '@type':            'ContactPoint',
        telephone:          '+55-81-98539-6158',
        contactType:        'customer service',
        availableLanguage:  'Portuguese',
      },
      // TODO: preencher com Instagram / Google Business quando existirem
      sameAs: [],
    }
  }

  if (props.type === 'destination') {
    const { data } = props
    schema = {
      '@context': 'https://schema.org',
      '@type':    'TouristDestination',
      name:       data.name,
      description: data.description || '',
      url:        `${SITE_URL}/destinos/${data.slug}`,
      image:      data.image || '',
      offers: data.price ? {
        '@type':        'Offer',
        price:          data.price,
        priceCurrency:  'BRL',
        availability:   'https://schema.org/InStock',
        seller: { '@id': `${SITE_URL}/#agencia` },
      } : undefined,
    }
  }

  if (props.type === 'blog') {
    const { data } = props
    schema = {
      '@context':         'https://schema.org',
      '@type':            'BlogPosting',
      headline:           data.title,
      description:        data.excerpt || '',
      image:              data.image || '',
      url:                `${SITE_URL}/blog/${data.slug}`,
      datePublished:      data.publishedAt || new Date().toISOString(),
      author: {
        '@type': 'Organization',
        name:    'Linha Reta Turismo',
      },
      publisher: {
        '@type': 'Organization',
        name:    'Linha Reta Turismo',
        logo: {
          '@type': 'ImageObject',
          url:     `${SITE_URL}/icon-512.png`,
        },
      },
    }
  }

  return (
    <script
      type="application/ld+json"
      // < impede que um "</script>" vindo de título/excerpt feche a tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
    />
  )
}
