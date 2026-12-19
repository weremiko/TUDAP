import type { Metadata } from "next"
import { Keynote2027Site } from "@/components/keynote-2027-site"
import "@/styles/keynote.css"

const BASE = "https://dilbilim.org.tr"

export const metadata: Metadata = {
  title: "KEYNOTE’27 — Yakında",
  description: "KEYNOTE’27 tarih, yer ve konuşmacı bilgileri yakında duyurulacak.",
  alternates: { canonical: `${BASE}/keynote/2027` },
  openGraph: {
    title: "KEYNOTE’27 — Yakında",
    description: "KEYNOTE’27 tarih, yer ve konuşmacı bilgileri yakında duyurulacak.",
    url: `${BASE}/keynote/2027`,
    siteName: "TÜDAP",
    locale: "tr_TR",
    type: "website",
  },
}

export default function Keynote2027Page() {
  return <Keynote2027Site />
}
