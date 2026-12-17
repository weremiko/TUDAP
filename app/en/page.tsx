import type { Metadata } from "next"
import Link from "next/link"
import { BookOpenText, CalendarDays, FileStack, Languages } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import {SectionCover} from "@/components/section-cover"

const BASE = "https://dilbilim.org.tr"

export const metadata: Metadata = {
  title: "TÜDAP — Turkish Linguistics Research Platform",
  description: "Research tools and resources for Turkish linguistics: IPA transcription, terminology, scholarly content and academic events.",
  keywords: ["Turkish linguistics", "IPA transcription", "Turkish phonetics", "linguistics terminology", "TÜDAP", "Turkish phonology"],
  alternates: { canonical: `${BASE}/en`, languages: { tr: BASE } },
  openGraph: {
    title: "TÜDAP — Turkish Linguistics Research Platform",
    description: "Tools and shared resources for research on Turkish.",
    url: `${BASE}/en`,
    siteName: "TÜDAP",
    locale: "en_US",
    type: "website",
  },
}

const RESOURCES = [
  { href: "/en/transcriber", icon: Languages, index: "01", title: "Phonetic transcription", detail: "Turn Turkish text into IPA, with broad and narrow transcription options.", access: "Sign-in required" },
  { href: "/terim-sozlugu", icon: BookOpenText, index: "02", title: "Terminology dictionary", detail: "Browse a growing collection of linguistics terms, definitions and English equivalents.", access: "Turkish interface" },
  { href: "/blog", icon: FileStack, index: "03", title: "Research contents", detail: "Articles and media shared by the Turkish linguistics community.", access: "Mostly Turkish" },
  { href: "/ajanda", icon: CalendarDays, index: "04", title: "Events agenda", detail: "Seminars, conferences and workshops taking place across Türkiye.", access: "Turkish interface" },
]

export default function EnHomePage() {
  return (
    <div lang="en" className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <SectionCover art="yaprak" title="Turkish Linguistics Research Platform">
        <p>Explore Turkish phonetics, terminology, research and academic events.</p>
      </SectionCover>
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 sm:py-16">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Explore TÜDAP</p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-foreground">Tools &amp; community resources</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">Start with the transcriber, then explore resources contributed to Turkish linguistics.</p>
          </div>
          <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:gap-x-10 sm:divide-y-0 lg:grid-cols-4">
            {RESOURCES.map(({ href, icon: Icon, index, title, detail, access }) => (
              <Link key={href} href={href} className="group flex min-h-52 flex-col border-b border-border py-5 sm:border-b-0 sm:py-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground">{index}</span>
                  <Icon className="h-5 w-5 text-[#153eae] transition-transform group-hover:-translate-y-0.5" />
                </div>
                <h3 className="mt-6 font-serif text-lg font-semibold text-foreground group-hover:text-primary">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{detail}</p>
                <span className="mt-4 text-[11px] font-medium uppercase text-[#505d70]">{access}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
