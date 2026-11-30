import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { getGlossaryEntryBySlug, getRelatedGlossaryEntries } from '@/app/actions/glossary'
import { getRelatedBlogPostsForTerm } from '@/app/actions/blog'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { createGlossarySlug } from '@/lib/glossary-slug'
import { serializeJsonLd } from '@/lib/structured-data'

const BASE_URL = 'https://dilbilim.org.tr'

type Props = {
  params: Promise<{ slug: string }>
}

function getDescription(text: string) {
  const normalized = text.replace(/\s+/g, ' ').trim()
  return normalized.length > 160 ? `${normalized.slice(0, 157).trimEnd()}...` : normalized
}

function getTurkishExample(term: string, definition: string) {
  return `Dilbilimci, “${term}” terimini “${definition}” anlamında kullandı.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const entry = await getGlossaryEntryBySlug(slug)
  if (!entry) return { title: 'Terim bulunamadı | Dilbilim Derneği' }

  const canonical = `${BASE_URL}/terim-sozlugu/${entry.canonicalSlug}`
  const description = getDescription(entry.resolvedDefinition)

  return {
    title: `${entry.term} nedir? | Dilbilim Terimleri Sözlüğü`,
    description,
    keywords: [entry.term, entry.category, entry.englishEquivalent].filter(Boolean),
    alternates: { canonical },
    openGraph: {
      title: `${entry.term} nedir?`,
      description,
      url: canonical,
      type: 'article',
    },
  }
}

export default async function GlossaryTermPage({ params }: Props) {
  const { slug } = await params
  const entry = await getGlossaryEntryBySlug(slug)
  if (!entry) notFound()
  if (slug !== entry.canonicalSlug) {
    permanentRedirect(`/terim-sozlugu/${entry.canonicalSlug}`)
  }

  const [relatedTerms, relatedPosts] = await Promise.all([
    getRelatedGlossaryEntries(entry.id),
    getRelatedBlogPostsForTerm(entry.term),
  ])
  const canonical = `${BASE_URL}/terim-sozlugu/${entry.canonicalSlug}`
  const alternateNames = entry.englishEquivalent
    .split(/[,;]/)
    .map((name) => name.trim())
    .filter(Boolean)

  const definedTerm = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    '@id': `${canonical}#defined-term`,
    name: entry.term,
    description: entry.resolvedDefinition,
    url: canonical,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: 'Dilbilim Terimleri Sözlüğü',
      url: `${BASE_URL}/terim-sozlugu`,
    },
    ...(alternateNames.length > 0 ? { alternateName: alternateNames } : {}),
  }

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(definedTerm) }}
      />
      <SiteHeader />
      <main className="container mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <nav aria-label="Ekmek kırıntısı" className="mb-8 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Ana Sayfa</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <Link href="/terim-sozlugu" className="hover:text-foreground">Terim Sözlüğü</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span className="text-foreground">{entry.term}</span>
        </nav>

        <article className="space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {entry.category && <span className="rounded-full bg-muted px-3 py-1">{entry.category}</span>}
              {entry.phonetic && <span className="font-mono text-primary">{entry.phonetic}</span>}
              {entry.englishEquivalent && <span className="italic">{entry.englishEquivalent}</span>}
            </div>
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">{entry.term}</h1>
            <p className="text-lg leading-relaxed text-foreground">{entry.resolvedDefinition}</p>
          </header>

          <section aria-labelledby="turkish-example" className="space-y-3">
            <h2 id="turkish-example" className="font-serif text-2xl font-semibold">Türkçe örnek</h2>
            <blockquote className="rounded-lg border-l-4 border-primary bg-muted/40 p-4 leading-relaxed">
              {getTurkishExample(entry.term, entry.resolvedDefinition)}
            </blockquote>
          </section>

          <section aria-labelledby="related-terms" className="space-y-3">
            <h2 id="related-terms" className="font-serif text-2xl font-semibold">İlişkili terimler</h2>
            {relatedTerms.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {relatedTerms.map((term) => (
                  <li key={term.id}>
                    <Link
                      href={`/terim-sozlugu/${createGlossarySlug(term.term, term.id)}`}
                      className="inline-flex rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary hover:text-primary"
                    >
                      {term.term}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                <Link href="/terim-sozlugu" className="text-primary hover:underline">
                  Sözlükteki diğer terimlere göz atın.
                </Link>
              </p>
            )}
          </section>

          <section aria-labelledby="related-articles" className="space-y-3">
            <h2 id="related-articles" className="font-serif text-2xl font-semibold">İlgili blog yazıları</h2>
            {relatedPosts.length > 0 ? (
              <ul className="space-y-3">
                {relatedPosts.map((post) => (
                  <li key={post.slug} className="rounded-lg border border-border p-4">
                    <Link href={`/blog/${post.slug}`} className="font-medium text-primary hover:underline">
                      {post.title}
                    </Link>
                    {post.excerpt && <p className="mt-1 text-sm text-muted-foreground">{post.excerpt}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                Bu terimle ilişkili yayımlanmış bir yazı bulunamadı.{' '}
                <Link href="/blog" className="text-primary hover:underline">Tüm blog yazılarına göz atın.</Link>
              </p>
            )}
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
