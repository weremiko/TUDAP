"use client"
import { usePathname } from "next/navigation"
import { ArrowUp } from "lucide-react"
import { OPEN_COOKIE_SETTINGS_EVENT } from "@/components/cookie-consent"
import { useContext } from "react"
import { MenuContent, navigation } from "./site-header"
import s from "./home-edition/home.module.css"

export function SiteFooter({
  home,
  english,
  children,
}: {
  english?: boolean
  home?: Record<string, string>
  children?: React.ReactNode
}) {
  const path = usePathname()
  const en = english ?? path.startsWith("/en")
  const defaults = useContext(MenuContent)
  const { tools, links } = navigation(home ?? defaults, en)
  return (
    <div className={s.page + " " + s.base}>
      <footer className={s.footer}>
        <div className={s.end}>
          <div className={s.about}>
            <h2>{en ? "Turkish Linguistics Research Platform" : "Türkçe Dilbilim Araştırma Platformu"}</h2>
            <p>
              {en
                ? "Linguistics articles, events and tools for studying Turkish."
                : "Türkçe üzerine yazılar, dilbilim etkinlikleri ve araştırma araçları."}
            </p>
            <a href="mailto:iletisim@dilbilim.org.tr">iletisim@dilbilim.org.tr</a>
          </div>
          <div>
            <h2>{en ? "Tools" : "Araçlar"}</h2>
            {tools.map(({ label, href }) => (
              <a key={label} href={href}>
                {label}
              </a>
            ))}
          </div>
          <div>
            <h2>Platform</h2>
            {links.map(([text, href]) => (
              <a key={text} href={href}>
                {text}
              </a>
            ))}
            <a href="/keynote/2027">KEYNOTE’27</a>
          </div>
          <div>
            <h2>{en ? "Links" : "Bağlantılar"}</h2>
            {!en && <a href="/sikca-sorulan-sorular">Sık sorulan sorular</a>}
            <a href={en ? "/en/brand" : "/kurumsal-kimlik"}>{en ? "Brand assets" : "Kurumsal kimlik"}</a>
            <a href="https://instagram.com/tudaporg">Instagram</a>
          </div>
        </div>
        <div className={s.legal}>
          <span>© {new Date().getFullYear()} TÜDAP</span>
          <a className={s.back} href="#bas">
            {en ? "Back to top" : "Başa dön"} <ArrowUp />
          </a>
          <a href={en ? "/en/privacy-policy" : "/gizlilik-politikasi"}>
            {en ? "Privacy policy" : "Gizlilik politikası"}
          </a>
          <a href={en ? "/en/terms-of-use" : "/kullanim-kosullari"}>
            {en ? "Terms of use" : "Kullanım koşulları"}
          </a>
          <a href={en ? "/en/cookie-policy" : "/cerez-politikasi"}>
            {en ? "Cookie policy" : "Çerez politikası"}
          </a>
          <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))}>
            {en ? "Cookie settings" : "Çerez tercihleri"}
          </button>
        </div>
        {children}
      </footer>
    </div>
  )
}
