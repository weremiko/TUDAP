"use client"

import { createContext, useContext, useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { BookOpen, ChevronDown, Compass, Globe2, Languages, Menu, X } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { safeLink } from "./home-edition/model"
import { accountUrl, type Destination } from "@/lib/access-path"
import s from "./home-edition/home.module.css"
const LANG_MAP: Record<string, string> = {
  "/en/cookie-policy": "/cerez-politikasi",
  "/cerez-politikasi": "/en/cookie-policy",
  "/": "/en",
  "/hakkinda": "/en/about",
  "/iletisim": "/en/contact",
  "/cevirici": "/en/transcriber",
  "/en": "/",
  "/en/about": "/hakkinda",
  "/en/contact": "/iletisim",
  "/en/transcriber": "/cevirici",
  "/en/privacy-policy": "/gizlilik-politikasi",
  "/en/terms-of-use": "/kullanim-kosullari",
  "/gizlilik-politikasi": "/en/privacy-policy",
  "/kullanim-kosullari": "/en/terms-of-use",
  "/kurumsal-kimlik": "/en/brand",
  "/en/brand": "/kurumsal-kimlik",
}

function Brand({ en }: { en: boolean }) {
  return (
    <a href={en ? "/en" : "/"} aria-label={en ? "TÜDAP home" : "TÜDAP ana sayfa"} className={s.brand}>
      <span>
        <img src="/tudap-symbol.png" width="48" height="48" alt="" />
      </span>
      TÜDAP
    </a>
  )
}

export function navigation(home: Record<string, string>, en = false) {
  const blog = safeLink(home.resource_blog_href, "/blog")
  const agenda = safeLink(home.resource_agenda_href, "/ajanda")
  const about = safeLink(home.platform_about_href, "/hakkinda")
  const team = safeLink(home.platform_team_href, "/takimimiz")
  const tools = [
    {
      art: "ses",
      label: "IPA Çevirici",
      title: home.tool_transcriber_title || "Sesbilimsel Abece Çeviricisi",
      sub: home.tool_transcriber_desc,
      href: safeLink(home.tool_transcriber_href, "/cevirici"),
      icon: Languages,
    },
    {
      art: "kitap",
      label: "Terim Sözlüğü",
      title: home.tool_glossary_title || "Dilbilim Terimleri Sözlüğü",
      sub: home.tool_glossary_desc,
      href: safeLink(home.tool_glossary_href, "/terim-sozlugu"),
      icon: BookOpen,
    },
    {
      art: "ufuk",
      label: "Dilbilim Pusulası",
      title: "Dilbilim Pusulası",
      sub: "Hangi dilbilimci tipisin? 20 önermeyle dilbilimdeki yerini bul.",
      href: "/pusula",
      icon: Compass,
    },
  ]
  const links = [
    ["İçerikler", blog],
    ["Ajanda", agenda],
    ["Hakkında", about],
    ["Takımımız", team],
    ["İletişim", "/iletisim"],
  ]

  return {
    tools: en
      ? [
          { ...tools[0], title: "Phonetic transcription", label: "Transcriber", href: "/en/transcriber" },
          { ...tools[1], title: "Terminology dictionary (TR)", label: "Dictionary (TR)" },
          { ...tools[2], title: "Dilbilim Pusulası (TR)", label: "Dilbilim Pusulası (TR)" },
        ]
      : tools,
    links: en
      ? [
          ["Contents", blog],
          ["Events", agenda],
          ["About", "/en/about"],
          ["Team", team],
          ["Contact", "/en/contact"],
        ]
      : links,
    blog,
    agenda,
    about,
    team,
  }
}

export const MenuContent = createContext<Record<string, string>>({})
export function MenuProvider({ home, children }: { home: Record<string, string>; children: React.ReactNode }) {
  return <MenuContent.Provider value={home}>{children}</MenuContent.Provider>
}
export function SiteHeader({
  home,
  returnTo = "/",
}: {
  home?: Record<string, string>
  returnTo?: Destination
}) {
  const defaults = useContext(MenuContent)
  const path = usePathname()
  const en = path.startsWith("/en") || returnTo === "/en/transcriber"
  const { tools, links } = navigation(home ?? defaults, en)
  const active = (href: string) => path === href || path.startsWith(href + "/")
  const [mobile, setMobile] = useState(false)
  const header = useRef<HTMLElement>(null)
  const menu = useRef<HTMLDetailsElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const { data: session } = authClient.useSession()
  const role = (session?.user as { role?: string } | undefined)?.role

  useEffect(() => {
    setMobile(false)
    if (menu.current) menu.current.open = false
  }, [path])
  useEffect(() => {
    function outside(e: Event) {
      if (!(e.target instanceof Node)) return
      if (menu.current && !menu.current.contains(e.target)) menu.current.open = false
      if (!header.current?.contains(e.target)) setMobile(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape") return
      if (menu.current?.open) {
        menu.current.open = false
        menu.current.querySelector("summary")?.focus()
      } else if (mobile) {
        setMobile(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener("keydown", escape)
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    return () => {
      document.removeEventListener("keydown", escape)
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
    }
  }, [mobile])
  return (
    <div className={s.page + " " + s.mast} id="bas" data-tudap={path}>
      <header className={s.header} ref={header}>
        <div className={s.top}>
          <div className={s.identity}>
            <Brand en={en} />
            <span>
              {en ? "Turkish Linguistics" : "Türkçe Dilbilim"}
              <br />
              {en ? "Research Platform" : "Araştırma Platformu"}
            </span>
          </div>
          <button
            type="button"
            className={s.mobile}
            ref={toggle}
            onClick={() => setMobile(!mobile)}
            aria-expanded={mobile}
            aria-controls="tudap-nav"
          >
            {mobile ? (en ? "Close" : "Kapat") : en ? "Menu" : "Menü"}
            {mobile ? <X /> : <Menu />}
          </button>
          <div className={s.navigation} id="tudap-nav" data-open={mobile}>
            <nav aria-label={en ? "Main navigation" : "Ana menü"}>
              <details ref={menu}>
                <summary data-active={tools.some((t) => active(t.href))}>
                  {en ? "Tools" : "Araçlar"} <ChevronDown aria-hidden />
                </summary>
                <div className={s.dropdown}>
                  {tools.map(({ title, href, icon: Icon }) => (
                    <a key={href + title} href={href} aria-current={active(href) ? "page" : undefined}>
                      <Icon aria-hidden />
                      {title}
                    </a>
                  ))}
                </div>
              </details>
              {links.map(([text, href]) => (
                <a key={text} href={href} aria-current={active(href) ? "page" : undefined}>
                  {text}
                </a>
              ))}
            </nav>
            <div className={s.auth}>
              <a
                href={
                  (path === "/sign-in" || path === "/sign-up") &&
                  (returnTo === "/cevirici" || returnTo === "/en/transcriber")
                    ? accountUrl(
                        path === "/sign-up" ? "sign-up" : "sign-in",
                        en ? "/cevirici" : "/en/transcriber",
                      )
                    : (LANG_MAP[path] ?? (en ? "/" : "/en"))
                }
                lang={en ? "tr" : "en"}
                aria-label={en ? "Türkçe" : "English"}
              >
                <Globe2 aria-hidden /> {en ? "TR" : "EN"}
              </a>
              {session?.user ? (
                <>
                  {(role === "admin" || role === "moderator") && (
                    <a href="/admin">{en ? "Admin" : "Yönetim"}</a>
                  )}
                  <a href="/profil">{en ? "Profile" : "Profil"}</a>
                  <button
                    onClick={async () => {
                      await authClient.signOut()
                      window.location.replace(en ? "/en" : "/")
                      setMobile(false)
                    }}
                  >
                    {en ? "Sign out" : "Çıkış yap"}
                  </button>
                </>
              ) : (
                <>
                  <a href={accountUrl("sign-in", returnTo)}>{en ? "Sign in" : "Giriş yap"}</a>
                  <a href={accountUrl("sign-up", returnTo)} className={s.register}>
                    {en ? "Sign up" : "Kayıt ol"}
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
    </div>
  )
}
