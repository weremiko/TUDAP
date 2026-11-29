"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

export const OPEN_COOKIE_SETTINGS_EVENT = "tudap:open-cookie-settings"

const CONSENT_KEY = "tudap-cookie-consent-v1"
const ADS_SCRIPT_ID = "tudap-adsense-script"
const GTM_SCRIPT_ID = "tudap-google-tag-manager"
const GTM_ID = "GTM-MWK6FJDF"
type ConsentChoice = "accepted" | "rejected"

declare global {
  interface Window {
    dataLayer?: Array<unknown | IArguments>
    gtag?: (...args: unknown[]) => void
  }
}

function setAdScriptEnabled(enabled: boolean) {
  const existingScript = document.getElementById(ADS_SCRIPT_ID)
  if (!enabled) {
    existingScript?.remove()
    return
  }
  if (existingScript) return

  const script = document.createElement("script")
  script.id = ADS_SCRIPT_ID
  script.async = true
  script.crossOrigin = "anonymous"
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1996929774645844"
  document.head.appendChild(script)
}

function setGoogleTagManagerEnabled(enabled: boolean) {
  const existingScript = document.getElementById(GTM_SCRIPT_ID)
  if (!enabled) {
    if (window.gtag) {
      window.gtag("consent", "update", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        analytics_storage: "denied",
      })
    }
    existingScript?.remove()
    return
  }
  if (existingScript) return

  const dataLayer = window.dataLayer ?? []
  window.dataLayer = dataLayer
  window.gtag = function () {
    dataLayer.push(arguments)
  }
  window.gtag("js", new Date())
  dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" })

  const script = document.createElement("script")
  script.id = GTM_SCRIPT_ID
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
  document.head.appendChild(script)
}

function readChoice(): ConsentChoice | null {
  try {
    const saved = window.localStorage.getItem(CONSENT_KEY)
    if (!saved) return null
    const parsed = JSON.parse(saved) as { version?: number; choice?: ConsentChoice }
    return parsed.version === 1 && (parsed.choice === "accepted" || parsed.choice === "rejected")
      ? parsed.choice
      : null
  } catch {
    return null
  }
}

export function CookieConsent() {
  const pathname = usePathname()
  const isEnglish = pathname.startsWith("/en")
  const [choice, setChoice] = useState<ConsentChoice | null>(null)
  const [ready, setReady] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const trackedPath = useRef<string | null>(null)

  useEffect(() => {
    const savedChoice = readChoice()
    setChoice(savedChoice)
    setAdScriptEnabled(savedChoice === "accepted")
    setGoogleTagManagerEnabled(savedChoice === "accepted")
    setReady(true)

    const openSettings = () => setSettingsOpen(true)
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings)
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, openSettings)
  }, [])

  useEffect(() => {
    if (choice !== "accepted" || !pathname || trackedPath.current === pathname) return
    trackedPath.current = pathname

    void fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).then((response) => {
      if (!response.ok) console.error("[analytics] Visit recording failed:", response.status)
    }).catch((error: unknown) => {
      console.error("[analytics] Visit recording failed:", error)
    })
  }, [choice, pathname])

  const saveChoice = (nextChoice: ConsentChoice) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify({
        version: 1,
        choice: nextChoice,
        updatedAt: new Date().toISOString(),
      }))
    } catch {
      return
    }
    setChoice(nextChoice)
    setSettingsOpen(false)
    setAdScriptEnabled(nextChoice === "accepted")
    setGoogleTagManagerEnabled(nextChoice === "accepted")
    if (nextChoice === "rejected") {
      trackedPath.current = null
      void fetch("/api/analytics/visit", { method: "DELETE", keepalive: true }).then((response) => {
        if (!response.ok) console.error("[analytics] Consent withdrawal failed:", response.status)
      }).catch((error: unknown) => {
        console.error("[analytics] Consent withdrawal failed:", error)
      })
    }
  }

  if (!ready || (choice && !settingsOpen)) return null

  return (
    <aside
      aria-label={isEnglish ? "Cookie preferences" : "Çerez tercihleri"}
      className="fixed inset-x-0 bottom-0 z-[80] border-t border-border bg-background/98 shadow-[0_-16px_48px_-28px_rgba(0,0,0,0.35)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="max-w-3xl">
          <h2 className="text-sm font-semibold text-foreground">
            {isEnglish ? "Your privacy choices" : "Çerez tercihleri"}
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-muted-foreground sm:text-sm">
            {isEnglish
              ? "Essential session cookies and requested local features keep the platform working. Google Tag Manager, anonymous usage analytics and optional Google advertising are enabled only if you allow them. You can change this choice later."
                : "Gerekli oturum çerezlerinin yanında, Google Tag Manager, anonim site kullanım istatistikleri ve isteğe bağlı Google reklamları yalnızca kabul etmeniz hâlinde etkinleşir. Tercihinizi daha sonra değiştirebilirsiniz."}{" "}
            <Link href={isEnglish ? "/en/privacy-policy" : "/cerez-politikasi"} className="font-medium text-foreground underline underline-offset-2">
              {isEnglish ? "Details" : "Ayrıntılar"}
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => saveChoice("accepted")}
            className="min-h-10 bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {isEnglish ? "Allow optional" : "Kabul et"}
          </button>
          <button
            type="button"
            onClick={() => saveChoice("rejected")}
            className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {isEnglish ? "Continue with essential only" : "Yalnızca gerekli çerezlerle devam et"}
          </button>
        </div>
      </div>
    </aside>
  )
}