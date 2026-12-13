import Link from "next/link"
import { AudioLines, BookOpen, ChevronRight, Compass, FlaskConical } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { HomeTabs } from "@/components/home-tabs"
import { HomeGlossarySearch } from "@/components/home-glossary-search"
import { Finder, Spotlight, Cover } from "@/components/home-edition/editorial"
import { Vowels } from "@/components/home-edition/vowels"
import { coverFor, safeLink } from "@/components/home-edition/model"
import s from "@/components/home-edition/home.module.css"
import { getBlogPosts } from "@/app/actions/blog"
import { getActiveAnnouncement } from "@/app/actions/announcements"
import { getEvents } from "@/app/actions/events"
import { getPageSections } from "@/app/actions/page-content"
import { AnnouncementPopup } from "@/components/announcement-popup"
import { serializeJsonLd } from "@/lib/structured-data"
import { db } from "@/lib/db"
import { glossaryEntries } from "@/lib/db/schema"
import type { Metadata } from "next"

const BASE = "https://dilbilim.org.tr"

const DEFAULT_HOME_TITLE = "TÜDAP — Türkçe Dilbilim Araştırma Platformu | IPA Çevirici & Terim Sözlüğü"
const DEFAULT_HOME_DESCRIPTION = "Türkçe Dilbilim Araştırma Platformu: ücretsiz IPA fonetik transkripsiyon aracı, 700+ madde başı, akademik içerikler ve etkinlik ajandası."

export async function generateMetadata(): Promise<Metadata> {
  const sections = await getPageSections("anasayfa")
  const content = Object.fromEntries(sections.map(({ key, content }) => [key, content]))
  const title = content.seo_title || DEFAULT_HOME_TITLE
  const description = content.seo_description || DEFAULT_HOME_DESCRIPTION

  return {
    title,
    description,
    keywords: [
      "türkçe dilbilim", "IPA çevirici", "fonetik transkripsiyon", "türkçe IPA",
      "sesbilimsel transkripsiyon", "dilbilim terimleri sözlüğü", "dilbilim araçları",
      "sesbilim", "sözdizimi", "morfoloji", "anlambilim", "türkçe ses bilgisi",
      "dilbilim semineri", "dilbilim konferansı", "TÜDAP", "dilbilim.org.tr",
      "uluslararası fonetik alfabe", "türkçe dilbilgisi akademik",
    ],
    alternates: {
      canonical: BASE,
      languages: { "en": `${BASE}/en`, "tr": BASE, "x-default": BASE },
    },
    openGraph: {
      title,
      description,
      url: BASE,
      siteName: "TÜDAP",
      locale: "tr_TR",
      type: "website",
      images: [{ url: `${BASE}/og-image.png`, width: 1200, height: 630, alt: "TÜDAP — Türkçe Dilbilim Araştırma Platformu" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${BASE}/og-image.png`],
    },
  }
}

const homepageJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Sesbilimsel Abece Çeviricisi",
    url: `${BASE}/cevirici`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    inLanguage: "tr",
    offers: { "@type": "Offer", price: "0", priceCurrency: "TRY" },
    description: "Türkçe metinleri IPA (Uluslararası Fonetik Alfabe) formatına dönüştüren ücretsiz akademik transkripsiyon aracı.",
    publisher: { "@type": "Organization", name: "TÜDAP", url: BASE },
    featureList: ["Geniş transkripsiyon", "Dar transkripsiyon", "700+ sözcük desteği", "Ücretsiz kullanım"],
  },
  {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Türkçe Dilbilim Terimleri Sözlüğü",
    url: `${BASE}/terim-sozlugu`,
    description: "700'den fazla dilbilim terimi, Türkçe örnekler ve akademik açıklamalar içeren ücretsiz veritabanı.",
    inLanguage: "tr",
    license: "https://creativecommons.org/licenses/by-nc/4.0/",
    creator: { "@type": "Organization", name: "TÜDAP", url: BASE },
    keywords: ["dilbilim", "sesbilim", "sözdizimi", "morfoloji", "anlambilim", "terminoloji"],
  },
]

const zone = "Europe/Istanbul"
const dateKey = new Intl.DateTimeFormat("sv-SE", { timeZone: zone })
const dateLabel = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: zone })
const month = new Intl.DateTimeFormat("tr-TR", { month: "short", timeZone: zone })
const kinds: Record<string, string> = { article: "Yazı", audio: "Ses", video: "Video", slides: "Sunum", document: "Belge" }

async function termIndex() {
  try {
    return await db.select({ term: glossaryEntries.term, id: glossaryEntries.id })
      .from(glossaryEntries)
      .orderBy(glossaryEntries.term)
  } catch (error) {
    console.error("Ana sayfa terim önerileri alınamadı", error)
    return []
  }
}

export default async function Home() {
  const [{ posts }, announcement, allEvents, sections, terms] = await Promise.all([
    getBlogPosts(1, 6, true),
    getActiveAnnouncement(),
    getEvents(),
    getPageSections("anasayfa"),
    termIndex(),
  ])
  const home: Record<string, string> = Object.fromEntries(sections.map(({ key, content }) => [key, content]))
  const blog = safeLink(home.resource_blog_href, "/blog")
  const agenda = safeLink(home.resource_agenda_href, "/ajanda")
  const today = dateKey.format(new Date())
  const events = allEvents.filter((event) => dateKey.format(event.endDate ?? event.date) >= today).slice(0, 5)
  const stories = posts.map((post) => ({
    title: post.title,
    slug: post.slug,
    href: "/blog/" + post.slug,
    excerpt: post.excerpt || "",
    kind: kinds[post.contentType] || "İçerik",
    cover: coverFor(post.slug),
    author: post.authorName,
    keywords: post.authorName + " " + post.tags,
    day: post.createdAt.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: zone }),
  }))
  const tools = [
    { title: home.tool_transcriber_title || "IPA Çevirici", href: safeLink(home.tool_transcriber_href, "/cevirici"), icon: AudioLines, keywords: home.tool_transcriber_title + " fonetik transkripsiyon" },
    { title: home.tool_glossary_title || "Terim Sözlüğü", href: safeLink(home.tool_glossary_href, "/terim-sozlugu"), icon: BookOpen, keywords: home.tool_glossary_title },
    { title: "Dilbilim Pusulası", href: "/pusula", icon: Compass, keywords: "Dilbilim Pusulası" },
    { title: "Ses Laboratuvarı", href: "#ses", icon: FlaskConical, keywords: "sesbilim ünlüler formant" },
  ]
  const items = [
    ...tools.map(({ title, href, keywords }) => ({ title, href, keywords, kind: "Araç" })),
    ...stories.map(({ title, href, keywords, kind }) => ({ title, href, keywords, kind })),
    ...events.map((event) => ({ title: event.title, href: safeLink(event.url, agenda), kind: "Etkinlik", keywords: event.location + " " + event.tags })),
    ...["blog", "agenda", "about", "team"].map((key, index) => {
      const field = (index < 2 ? "resource_" : "platform_") + key
      const fallback = [blog, agenda, "/hakkinda", "/takimimiz"][index]
      return {
        title: home[field + "_title"] || key,
        href: safeLink(home[field + "_href"], fallback),
        kind: "Sayfa",
        keywords: key,
      }
    }),
  ]

  function eventLink(event: (typeof events)[number], brief = false) {
    const start = dateKey.format(event.date)
    const range = event.endDate && dateKey.format(event.endDate) !== start
    return (
      <a key={event.id} className={s.event} href={safeLink(event.url, agenda)}>
        <time dateTime={start}><b>{start.slice(-2)}</b>{month.format(event.date).toLocaleUpperCase("tr-TR")}</time>
        <div>
          <strong>{event.title}</strong>
          <span>{dateLabel.format(event.date)}{range && " – " + dateLabel.format(event.endDate!)}{event.location && " · " + event.location}</span>
          {!brief && event.description && event.description !== event.title && <p>{event.description}</p>}
        </div>
        <ChevronRight aria-hidden="true" />
      </a>
    )
  }

  return (
    <div className={s.page}>
      {homepageJsonLd.map((schema, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      ))}
      <SiteHeader />
      <AnnouncementPopup announcement={announcement} />
      <main className={s.layout}>
        <aside className={s.side}>
          <div className={s.rail}>
            <Finder items={items} terms={terms} label={home.term_search_label} example={home.term_search_placeholder} submit={home.term_search_button} />
            <nav aria-label="Hızlı erişim" className={s.quick}>
              <h2 className={s.label}>Hızlı erişim</h2>
              {tools.map(({ title, href, icon: Icon }) => (
                <Link key={href + title} href={href}><Icon aria-hidden="true" />{title}<ChevronRight aria-hidden="true" /></Link>
              ))}
            </nav>
            <div className={s.nearest}>
              <h2 className={s.label}>{events.length ? "Yaklaşan etkinlik" : home.roadmap_eyebrow}</h2>
              {events.length ? eventLink(events[0], true) : <p>{home.events_empty_description}</p>}
              <Link className={s.under} href={agenda}>{home.roadmap_link_label}</Link>
            </div>
          </div>
        </aside>
        <div className={s.body}>
          <Spotlight stories={stories.slice(0, 4)} home={home} />
          {events.length > 0 && <div className={s.mobileEvent}>{eventLink(events[0], true)}</div>}
          {stories.length > 1 && (
            <section className={s.section}>
              <p className={s.label}>{home.blog_eyebrow}</p>
              <div className={s.heading}><h2>{home.blog_title}</h2><Link className={s.under} href={blog}>Tüm içerikler</Link></div>
              <div className={s.grid}>
                {stories.slice(1, 5).map((story) => (
                  <Link key={story.slug} href={story.href}>
                    <div className={s.crop}><Cover story={story} /></div>
                    <small>{story.day}</small><h3>{story.title}</h3><p>{story.author}</p>
                  </Link>
                ))}
              </div>
              {stories.slice(5).map((story) => <Link className={s.more} key={story.slug} href={story.href}>{story.title}<ChevronRight aria-hidden="true" /></Link>)}
            </section>
          )}
          <Vowels />
          <section className={s.section}>
            <p className={s.label}>{home.roadmap_eyebrow}</p>
            <div className={s.heading}><h2>{home.roadmap_title}</h2><Link className={s.under} href={agenda}>{home.roadmap_link_label}</Link></div>
            {events.length ? events.map((event) => eventLink(event)) : <><h3>{home.events_empty_title}</h3><p>{home.events_empty_description}</p></>}
          </section>
          <section className={s.section}>
            <p className={s.label}>{home.tools_eyebrow}</p>
            <div className={s.heading}><h2>{home.tools_title}</h2></div>
            <HomeTabs content={home} />
          </section>
          <div className={s.lookup}><HomeGlossarySearch content={home} /></div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
