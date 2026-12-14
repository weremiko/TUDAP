"use client"
import { useRef, useState, type CSSProperties } from "react"
import { ArrowUpRight, ArrowRight, CalendarDays, MapPin, Languages, BookOpen, Compass } from "lucide-react"
import { AnnouncementPopup } from "@/components/announcement-popup"
import { SiteHeader } from "../site-header"
import { SiteFooter } from "../site-footer"
import { coverStory, safeLink, type Story } from "./model"
import { Spotlight } from "./spotlight"
import { Reading } from "./reading"
import { useMotion } from "./motion"

import s from "./home.module.css"

type EventInfo = {
  title: string
  month: string
  start: string
  end: string
  href: string
  organizer: string
  location: string
  description: string
}
type Props = {
  home: Record<string, string>
  stories: Story[]
  events: EventInfo[]
  people: Record<string, string>
  announcement: { id: number; title: string; content: string; linkLabel: string | null; linkUrl: string | null } | null
}

function getNavigation(home: Props["home"]) {
  const blog = safeLink(home.resource_blog_href, "/blog")
  const agenda = safeLink(home.resource_agenda_href, "/ajanda")
  const about = safeLink(home.platform_about_href, "/hakkinda")
  const team = safeLink(home.platform_team_href, "/takimimiz")
  const tools = [
    {
      art: "ses",
      label: "IPA Çevirici",
      title: home.tool_transcriber_title || "Sesbilimsel Abece Çeviricisi",
      sub: home.tool_transcriber_desc || "Türkçe metinleri IPA’ya dönüştürün.",
      href: safeLink(home.tool_transcriber_href, "/cevirici"),
      icon: Languages,
    },
    {
      art: "kitap",
      label: "Terim Sözlüğü",
      title: home.tool_glossary_title || "Dilbilim Terimleri Sözlüğü",
      sub: home.tool_glossary_desc || "Dilbilim terimlerini ve açıklamalarını inceleyin.",
      href: safeLink(home.tool_glossary_href, "/terim-sozlugu"),
      icon: BookOpen,
    },
    {
      art: "ufuk",
      label: "Dilbilim Pusulası",
      title: "Dilbilim Pusulası",
      sub: "Dilbilime yaklaşımınızı keşfedin.",
      href: "/pusula",
      icon: Compass,
    },
  ]
  return { blog, agenda, about, team, tools }
}

function Calendar({ events, home, agenda }: { events: EventInfo[]; home: Props["home"]; agenda: string }) {
  const [position, setPosition] = useState(0)
  const selection = events[position] || events[0]
  const month =
    selection &&
    new Intl.DateTimeFormat("tr-TR", { month: "long", timeZone: "UTC" }).format(new Date(selection.start))
  return (
    <section className={s.agenda} data-scene aria-labelledby="agenda-title">
      <div className={s.agendaInner}>
        <a
          className={s.poster}
          href={selection?.href || agenda}
          aria-label={
            selection
              ? selection.title +
                " · " +
                selection.start.slice(-2) +
                " " +
                month +
                " " +
                selection.start.slice(0, 4)
              : "Ajanda"
          }
        >
          <img src="/anasayfa/salon.webp" loading="lazy" width={621} height={621} alt="" />
          {selection && (
            <div key={selection.start} className={s.sun}>
              <b>{selection.start.slice(-2)}</b>
              <i>{month}</i>
            </div>
          )}
        </a>
        <div className={s.program}>
          <div className={s.heading}>
            <h2 id="agenda-title">{home.roadmap_eyebrow || "Ajanda"}</h2>
            <a href={agenda} className={s.line}>
              {home.roadmap_link_label || "Tüm ajanda"} <ArrowRight />
            </a>
          </div>
          {events.length === 0 && (
            <div className={s.empty}>
              <CalendarDays />
              <p>{home.events_empty_description || "Şu anda yaklaşan etkinlik bulunmuyor."}</p>
            </div>
          )}
          {events.map((e, i) => (
            <a
              className={s.event}
              data-active={e === selection}
              onPointerEnter={() => setPosition(i)}
              onFocus={() => setPosition(i)}
              key={e.title + e.start}
              href={e.href}
            >
              <time dateTime={e.start}>
                <b>{e.start.slice(-2)}</b>
                <span>
                  {e.month} {e.start.slice(0, 4)}
                </span>
              </time>
              <div>
                <h3>{e.title}</h3>
                {e.end && <small>Bitiş {e.end}</small>}
                {e.location && (
                  <p>
                    <MapPin aria-hidden />
                    {e.location}
                  </p>
                )}
                {e.organizer && e.organizer !== e.location && <small>{e.organizer}</small>}
                {!e.organizer && e.description && e.description !== e.title && <small>{e.description}</small>}
              </div>
              <ArrowUpRight aria-hidden />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Edition({ home, stories, events, people, announcement }: Props) {
  const page = useRef<HTMLDivElement>(null)
  useMotion(page)
  const { blog, agenda, about, team, tools } = getNavigation(home)
  const origin = stories.find((p) => p.slug === "tudap-nasil-dogdu")
  const more = stories.filter((p) => p !== origin)
  const slides = more.flatMap((story) => coverStory(story) || [])
  const further = more.filter((story) => !slides.some((entry) => entry.href === story.href))
  const name = home.hero_eyebrow || "Türkçe Dilbilim Araştırma Platformu"
  return (
    <div className={s.page} ref={page}>
      <SiteHeader />
      <AnnouncementPopup announcement={announcement} />
      <main>
        <Spotlight features={slides} blog={blog} name={name} />
        <section id="araclar" className={s.tools} aria-label="Araçlar">
          <nav className={s.objects} aria-label="Dilbilim araçları">
            {[tools[1], tools[0], tools[2]].map(({ href, label, art, sub }) => (
              <a key={label} href={href}>
                <div className={s.object}>
                  <img src={"/anasayfa/" + art + ".webp"} loading="lazy" alt="" />
                </div>
                <div className={s.caption}>
                  <h3>
                    {label} <ArrowUpRight aria-hidden />
                  </h3>
                  <p>{sub}</p>
                </div>
              </a>
            ))}
          </nav>
        </section>

        <Calendar agenda={agenda} events={events} home={home} />
        {further.length > 0 && (
          <Reading items={further} title={home.resource_blog_title || "Blog"} blog={blog} />
        )}
        {stories.length === 0 && (
          <section className={s.intro}>
            <h2>{name}</h2>
            <p>{home.hero_description}</p>
            <a className={s.line} href={about}>
              Hakkında <ArrowRight />
            </a>
          </section>
        )}
        {origin && (
          <section className={s.history} data-scene>
            <a href={origin.href}>
              <div className={s.illustration}>
                <img loading="lazy" src="/anasayfa/turna.webp" alt="" />
              </div>
              <div className={s.copy}>
                <div className={s.category}>{[origin.author, origin.day].filter(Boolean).join(" · ")}</div>
                <h2>{origin.title}</h2>
                <p>{origin.excerpt}</p>
                <span className={s.line}>
                  Yazıyı oku <ArrowRight />
                </span>
              </div>
            </a>
          </section>
        )}
        <section className={s.people} aria-label="Platform">
          <div>
            <h2>Takımımız</h2>
            {people.kurucu && (
              <p>
                <span>Kurucu</span>
                {people.kurucu}
              </p>
            )}
            {people.akademik_danisman && (
              <p>
                <span>Akademik danışman</span>
                {people.akademik_danisman}
              </p>
            )}
            <a href={team} className={s.line}>
              Ekibi tanıyın <ArrowRight />
            </a>
          </div>
          <div>
            <h2>Katkıda bulunun</h2>
            <a href="/documents/icerik-yazim-yonergesi.docx" download>
              İçerik yazım yönergesi <small>DOCX</small> <ArrowUpRight />
            </a>
            <a href="/profil/blog-basvurusu">
              Yazı başvurusu <ArrowUpRight />
            </a>
            <a href="mailto:iletisim@dilbilim.org.tr?subject=Etkinlik%20duyurusu">
              Etkinlik duyurusu gönderin <ArrowUpRight />
            </a>
            <a href="/iletisim">
              İletişim ve iş birliği <ArrowUpRight />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter>
        <div className={s.imprint} data-scene aria-hidden="true">
          <svg
            className={s.generated}
            viewBox="0 0 1200 385"
            fill="#173cbe"
            stroke="#8db5ff"
            strokeWidth=".95"
            strokeLinejoin="round"
          >
            <defs>
              <text id="tudap-word" x="-6" y="326" textLength="1150" lengthAdjust="spacingAndGlyphs">
                TÜDAP
              </text>
            </defs>
            {Array.from({ length: 18 }, (_, index) => (
              <use key={index} href="#tudap-word" style={{ "--i": 17 - index } as CSSProperties} />
            ))}
          </svg>
        </div>
      </SiteFooter>
    </div>
  )
}
