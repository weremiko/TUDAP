import { Edition } from "@/components/home-edition/atlas"
import { coverFor, safeLink } from "@/components/home-edition/model"
import { getBlogPosts, getBlogPostBySlug } from "@/app/actions/blog"
import { getActiveAnnouncement } from "@/app/actions/announcements"
import { getEvents } from "@/app/actions/events"
import { getPageSections } from "@/app/actions/page-content"
import { AnnouncementPopup } from "@/components/announcement-popup"
import { serializeJsonLd } from "@/lib/structured-data"
import type { Metadata } from "next"

const BASE = "https://dilbilim.org.tr"

const DEFAULT_HOME_TITLE = "TÜDAP — Türkçe Dilbilim Araştırma Platformu | IPA Çevirici & Terim Sözlüğü"
const DEFAULT_HOME_DESCRIPTION =
  "Türkçe Dilbilim Araştırma Platformu: ücretsiz IPA fonetik transkripsiyon aracı, 700+ madde başı, akademik içerikler ve etkinlik ajandası."

export async function generateMetadata(): Promise<Metadata> {
  const sections = await getPageSections("anasayfa")
  const content = Object.fromEntries(sections.map(({ key, content }) => [key, content]))
  const title = content.seo_title || DEFAULT_HOME_TITLE
  const description = content.seo_description || DEFAULT_HOME_DESCRIPTION

  return {
    title,
    description,
    keywords: [
      "türkçe dilbilim",
      "IPA çevirici",
      "fonetik transkripsiyon",
      "türkçe IPA",
      "sesbilimsel transkripsiyon",
      "dilbilim terimleri sözlüğü",
      "dilbilim araçları",
      "sesbilim",
      "sözdizimi",
      "morfoloji",
      "anlambilim",
      "türkçe ses bilgisi",
      "dilbilim semineri",
      "dilbilim konferansı",
      "TÜDAP",
      "dilbilim.org.tr",
      "uluslararası fonetik alfabe",
      "türkçe dilbilgisi akademik",
    ],
    alternates: {
      canonical: BASE,
      languages: { en: `${BASE}/en`, tr: BASE, "x-default": BASE },
    },
    openGraph: {
      title,
      description,
      url: BASE,
      siteName: "TÜDAP",
      locale: "tr_TR",
      type: "website",
      images: [
        {
          url: `${BASE}/og-image.png`,
          width: 1200,
          height: 630,
          alt: "TÜDAP — Türkçe Dilbilim Araştırma Platformu",
        },
      ],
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
    description:
      "Türkçe metinleri IPA (Uluslararası Fonetik Alfabe) formatına dönüştüren ücretsiz akademik transkripsiyon aracı.",
    publisher: { "@type": "Organization", name: "TÜDAP", url: BASE },
    featureList: ["Geniş transkripsiyon", "Dar transkripsiyon", "700+ sözcük desteği", "Ücretsiz kullanım"],
  },
  {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Türkçe Dilbilim Terimleri Sözlüğü",
    url: `${BASE}/terim-sozlugu`,
    description:
      "700'den fazla dilbilim terimi, Türkçe örnekler ve akademik açıklamalar içeren ücretsiz veritabanı.",
    inLanguage: "tr",
    license: "https://creativecommons.org/licenses/by-nc/4.0/",
    creator: { "@type": "Organization", name: "TÜDAP", url: BASE },
    keywords: ["dilbilim", "sesbilim", "sözdizimi", "morfoloji", "anlambilim", "terminoloji"],
  },
]

const zone = "Europe/Istanbul"
const dateKey = new Intl.DateTimeFormat("sv-SE", { timeZone: zone })
const month = new Intl.DateTimeFormat("tr-TR", { month: "short", timeZone: zone })
const postDate = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" })
const day = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: zone })
const kinds: Record<string, string> = { article: "Yazı", video: "Video", slides: "Sunum", document: "Belge" }

export default async function Home() {
  const [blogResult, announcementResult, eventsResult, sectionsResult, peopleResult] = await Promise.allSettled([
    getBlogPosts(1, 6, true),
    getActiveAnnouncement(),
    getEvents(),
    getPageSections("anasayfa"),
    getPageSections("takimimiz"),
  ])
  const posts = blogResult.status === "fulfilled" ? blogResult.value.posts : []
  const announcement = announcementResult.status === "fulfilled" ? announcementResult.value : null
  const allEvents = eventsResult.status === "fulfilled" ? eventsResult.value : []
  const sections = sectionsResult.status === "fulfilled" ? sectionsResult.value : []
  const people = peopleResult.status === "fulfilled" ? peopleResult.value : []
  const home: Record<string, string> = Object.fromEntries(sections.map(({ key, content }) => [key, content]))
  const today = dateKey.format(new Date())
  const events = allEvents
    .filter((e) => dateKey.format(e.endDate && e.endDate > e.date ? e.endDate : e.date) >= today)
    .slice(0, 3)
    .map((e) => ({
      title: e.title,
      month: month.format(e.date),
      start: dateKey.format(e.date),
      end:
        e.endDate && e.endDate > e.date && dateKey.format(e.endDate) !== dateKey.format(e.date)
          ? day.format(e.endDate)
          : "",
      href: safeLink(e.url, safeLink(home.resource_agenda_href, "/ajanda")),
      location: e.location || "",
      organizer: e.organizer || "",
      description: e.description || "",
    }))
  const originSlug = "tudap-nasil-dogdu"
  const origin = posts.some((p) => p.slug === originSlug)
    ? null
    : await getBlogPostBySlug(originSlug).catch(() => null)
  const visible = origin?.published && origin.submissionStatus === "approved" ? [...posts, origin] : posts
  const stories = visible.map((p) => ({
    title: p.title,
    slug: p.slug,
    href: "/blog/" + p.slug,
    excerpt: p.excerpt || "",
    kind: kinds[p.contentType] || "İçerik",
    cover: coverFor(p.slug),
    author: p.authorName || "",
    topic: (p.tags || "").split(",")[0].trim(),
    day: postDate.format(p.createdAt),
  }))

  return (
    <>
      {homepageJsonLd.map((schema, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      ))}
      <AnnouncementPopup announcement={announcement} />
      <Edition
        people={Object.fromEntries(
          people.filter((r) => ["kurucu", "akademik_danisman"].includes(r.key)).map((r) => [r.key, r.content]),
        )}
        home={home}
        stories={stories}
        events={events}
      />
    </>
  )
}
