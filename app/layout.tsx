import { MenuProvider } from "@/components/site-header"
import { getPageSections } from "@/app/actions/page-content"
import type React from "react"
import type { Metadata, Viewport } from "next"
import { headers } from "next/headers"
import { Inter } from "next/font/google"
import { CookieConsent } from "@/components/cookie-consent"
import { serializeJsonLd } from "@/lib/structured-data"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

const BASE = "https://dilbilim.org.tr"

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: {
    default: "TÜDAP — Türkçe Dilbilim Araştırma Platformu",
    template: "%s | TÜDAP",
  },
  description:
    "Türkçe Dilbilim Araştırma Platformu: Türkiye Türkçesine özgü IPA fonetik transkripsiyon, dilbilim terimleri sözlüğü, akademik içerikler ve etkinlik ajandası.",
  keywords: [
    "türkçe dilbilim", "IPA çevirici", "fonetik transkripsiyon", "türkçe IPA",
    "dilbilim terimleri sözlüğü", "sesbilim", "sözdizimi", "anlambilim",
    "dilbilim semineri", "dilbilim konferansı", "türkçe ses bilgisi",
    "TÜDAP", "dilbilim.org.tr", "türkçe dilbilgisi", "morfoloji",
  ],
  authors: [{ name: "TÜDAP", url: BASE }],
  creator: "TÜDAP",
  publisher: "TÜDAP",
  alternates: { canonical: BASE },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: BASE,
    siteName: "TÜDAP",
    title: "TÜDAP — Türkçe Dilbilim Araştırma Platformu",
    description: "Türkiye Türkçesine özgü IPA fonetik transkripsiyon, dilbilim terimleri sözlüğü, içerikler ve etkinlik ajandası.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "TÜDAP — Türkçe Dilbilim Araştırma Platformu" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "TÜDAP — Türkçe Dilbilim Araştırma Platformu",
    description: "Türkçe dilbilim araştırmaları için ücretsiz araçlar, içerikler ve etkinlik ajandası.",
    images: ["/og-image.png"],
  },
  icons: { icon: "/icon.png", apple: "/icon.png" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" } },
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
}

const org = {
  "@type": "Organization",
  "@id": `${BASE}/#organization`,
  name: "TÜDAP",
  alternateName: "Türkçe Dilbilim Araştırma Platformu",
  url: BASE,
  logo: {
    "@type": "ImageObject",
    url: `${BASE}/og-image.png`,
    width: 1200,
    height: 630,
  },
  email: "iletisim@dilbilim.org.tr",
  sameAs: [`${BASE}/hakkinda`, `${BASE}/en/about`],
  foundingDate: "2024",
  description: "Türkiye Türkçesine özgü IPA fonetik transkripsiyon, dilbilim terimleri sözlüğü, akademik içerikler ve etkinlik ajandası sunan ücretsiz platformdur.",
}

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BASE}/#website`,
    name: "TÜDAP",
    alternateName: "Türkçe Dilbilim Araştırma Platformu",
    url: BASE,
    inLanguage: ["tr", "en"],
    description: "Türkçe Dilbilim Araştırma Platformu — IPA fonetik transkripsiyon, dilbilim terimleri sözlüğü, akademik içerikler ve etkinlik ajandası.",
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${BASE}/terim-sozlugu?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
    publisher: { "@id": `${BASE}/#organization` },
  },
  {
    "@context": "https://schema.org",
    ...org,
  },
]

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers()
  const rows=await getPageSections("anasayfa")
  const menu=Object.fromEntries(rows.filter(({key}) => /^(tool_(transcriber|glossary)_(href|title|desc)|resource_(blog|agenda)_href|platform_(team|about)_href)$/.test(key)).map(({key,content})=>[key,content]))
  const maintenanceAdmin = requestHeaders.get('x-tudap-maintenance-admin') === 'true'
  const maintenanceLocale = requestHeaders.get('x-tudap-maintenance-locale')

  return (
    <html lang="tr" className={`${inter.variable} bg-background`}>
      <head>
        {structuredData.map((schema, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
          />
        ))}
      </head>
      <body className="font-sans antialiased">
        {maintenanceAdmin && (
          <div role="status" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-primary px-4 py-2 text-center text-xs font-medium text-primary-foreground">
            <span>{maintenanceLocale === 'en' ? 'Maintenance mode is on.' : 'Bakım modu açık.'}</span>
            <a href="/admin/bakim" className="underline underline-offset-2">
              {maintenanceLocale === 'en' ? 'Manage settings' : 'Ayarları yönet'}
            </a>
          </div>
        )}
        <MenuProvider home={menu}>{children}</MenuProvider>
        <CookieConsent />
      </body>
    </html>
  )
}
