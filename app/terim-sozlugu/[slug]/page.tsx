import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { getGlossaryEntryBySlug, getRelatedGlossaryEntries } from '@/app/actions/glossary'
import { getRelatedBlogPostsForTerm } from '@/app/actions/blog'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { createGlossarySlug } from '@/lib/glossary-slug'
import { serializeJsonLd } from '@/lib/structured-data'
import { ArrowLeft, ArrowUpRight, BookOpen, Languages, Volume2 } from 'lucide-react'

const BASE_URL = 'https://dilbilim.org.tr'

type Props = {
  params: Promise<{ slug: string }>
}

function getDescription(text: string) {
  const normalized = text.replace(/\s+/g, ' ').trim()
  return normalized.length > 160 ? `${normalized.slice(0, 157).trimEnd()}...` : normalized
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
    <div className="flex min-h-screen flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(definedTerm) }}
      />
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <nav aria-label="Ekmek kırıntısı" className="mb-7 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">Ana Sayfa</Link>
          <span aria-hidden="true">/</span>
          <Link href="/terim-sozlugu" className="transition-colors hover:text-foreground">Terim Sözlüğü</Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[14rem] truncate text-foreground sm:max-w-none">{entry.term}</span>
        </nav>

        <article>
          <header className={`relative isolate overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-background p-6 shadow-sm sm:p-9 lg:p-12 ${entry.phonetic || entry.englishEquivalent ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-center lg:gap-12' : ''}`}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Sözlük maddesi
                </span>
                {entry.category && (
                  <span className="rounded-full bg-muted/80 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                    {entry.category}
                  </span>
                )}
              </div>
              <h1 className="mt-6 break-words font-serif text-5xl font-bold leading-[0.95] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
                {entry.term}
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-foreground/90 sm:text-lg">
                {entry.resolvedDefinition}
              </p>
            </div>

            {(entry.phonetic || entry.englishEquivalent) && (
              <aside aria-label="Terim bilgileri" className="mt-8 grid gap-3 sm:grid-cols-2 lg:mt-0 lg:grid-cols-1">
                {entry.phonetic && (
                  <div className="rounded-2xl border border-border/80 bg-background/75 p-4 backdrop-blur-sm">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
                      Fonetik gösterim
                    </div>
                    <p className="mt-3 font-mono text-lg text-foreground">{entry.phonetic}</p>
                  </div>
                )}
                {entry.englishEquivalent && (
                  <div className="rounded-2xl border border-border/80 bg-background/75 p-4 backdrop-blur-sm">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Languages className="h-4 w-4 text-primary" aria-hidden="true" />
                      İngilizce karşılık
                    </div>
                    <p className="mt-3 text-base font-medium leading-relaxed text-foreground">
                      {entry.englishEquivalent}
                    </p>
                  </div>
                )}
              </aside>
            )}
          </header>

          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]">
            <section aria-labelledby="related-terms" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Sözlükte keşfet</p>
                  <h2 id="related-terms" className="mt-2 font-serif text-3xl font-semibold text-foreground">İlişkili terimler</h2>
                </div>
                {relatedTerms.length > 0 && (
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                    {relatedTerms.length} madde
                  </span>
                )}
              </div>
              {relatedTerms.length > 0 ? (
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {relatedTerms.map((term) => (
                    <li key={term.id}>
                      <Link
                        href={`/terim-sozlugu/${createGlossarySlug(term.term, term.id)}`}
                        className="group flex h-full items-center justify-between gap-4 rounded-2xl border border-border/80 bg-background/60 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/[0.03] hover:shadow-sm"
                      >
                        <span className="min-w-0">
                          <span className="block break-words font-serif text-xl font-semibold text-foreground transition-colors group-hover:text-primary">
                            {term.term}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">{term.category}</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-6 rounded-2xl border border-dashed border-border p-5 text-sm leading-relaxed text-muted-foreground">
                  Bu madde için henüz ilişkili terim yok.{' '}
                  <Link href="/terim-sozlugu" className="font-semibold text-primary hover:underline">
                    Sözlüğe dön
                  </Link>
                </p>
              )}
            </section>

            <section aria-labelledby="related-articles" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Okumaya devam et</p>
              <h2 id="related-articles" className="mt-2 font-serif text-3xl font-semibold text-foreground">İlgili yazılar</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Bu terimle bağlantılı blog içerikleri.
              </p>
              {relatedPosts.length > 0 ? (
                <ul className="mt-5 space-y-3">
                  {relatedPosts.map((post) => (
                    <li key={post.slug}>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="group block rounded-2xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-primary/40 hover:bg-primary/[0.03]"
                      >
                        <span className="flex items-start justify-between gap-3 font-semibold leading-snug text-foreground group-hover:text-primary">
                          {post.title}
                          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                        </span>
                        {post.excerpt && (
                          <span className="mt-2 line-clamp-3 block text-sm leading-relaxed text-muted-foreground">
                            {post.excerpt}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-border p-5">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Bu terimle ilişkili yayımlanmış bir yazı bulunamadı.
                  </p>
                  <Link href="/blog" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                    Blog yazılarını keşfet
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          </div>

          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border/80 bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-start gap-3">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                Başka bir terim mi arıyorsunuz? Sözlükte arama yaparak keşfetmeye devam edin.
              </p>
            </div>
            <Link
              href={`/terim-sozlugu?search=${encodeURIComponent(entry.term)}`}
              className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-primary hover:underline"
            >
              Sözlükte ara
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
