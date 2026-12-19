import type { Metadata } from "next"
import { KeynoteSite } from "@/components/keynote-site"
import { getPageSections } from "@/app/actions/page-content"
import "@/styles/keynote.css"

const BASE = "https://dilbilim.org.tr"

export const metadata: Metadata = {
  title: "KEYNOTE’26 — Etkinlik Arşivi",
  description: "KEYNOTE’26 etkinlik arşivi. 2026 lansman etkinliği tamamlandı.",
  alternates: { canonical: `${BASE}/keynote/2026` },
  openGraph: {
    title: "KEYNOTE’26 — Etkinlik Arşivi",
    description: "15 Aralık 2026 · Köyceğiz, Merkez Kütüphane · TÜDAP lansmanı",
    url: `${BASE}/keynote/2026`,
    siteName: "TÜDAP",
    locale: "tr_TR",
    type: "website",
  },
}

export default async function Keynote2026Page() {
  const sections = await getPageSections("keynote")
  const values = Object.fromEntries(sections.map(({ key, content }) => [key, content]))

  return (
    <KeynoteSite
      archive
      hero={{
        eyebrow: values.hero_eyebrow ?? "TÜDAP LANSMANI",
        title: values.hero_title ?? "Dilbilimde\ndijital gelecek\nkuruluyor.",
        description: values.hero_description ?? "Türkçe Dilbilim Araştırma Platformu’nun lansman buluşması.",
        date: values.hero_date ?? "15 Aralık 2026",
        location: values.hero_location ?? "Köyceğiz Merkez Kütüphane",
        posterUrl: values.hero_poster_url ?? "",
      }}
    />
  )
}
