import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { accountUrl, type Destination } from "@/lib/access-path"
import type { ReactNode } from "react"

export function AccountFrame({
  mode,
  returnTo,
  children,
}: {
  mode: "sign-in" | "sign-up"
  returnTo: Destination
  children: ReactNode
}) {
  const join = mode === "sign-up"
  const ipa = returnTo === "/cevirici" || returnTo === "/en/transcriber"
  const en = returnTo === "/en/transcriber"
  return (
    <div className="account-page" lang={en ? "en" : "tr"}>
      <SiteHeader returnTo={returnTo} />
      <main data-account="" className="account-layout">
        <div className="account-art" data-join={join}>
          <img src={join ? "/anasayfa/gecit.webp" : "/anasayfa/yaprak.webp"} alt="" />
        </div>
        <div className="account-panel">
          <div>
            <p className="account-target">
              {ipa ? (en ? "Phonetic transcription" : "Sesbilimsel Abece Çeviricisi") : "TÜDAP"}
            </p>
            <h1>{en ? (join ? "Create account" : "Sign in") : join ? "Hesap oluştur" : "Giriş yap"}</h1>
            {ipa && (
              <p className="account-reason" lang={en ? "en" : "tr"}>
                {en
                  ? "Sign in or create a free account to use the IPA transcriber."
                  : join
                    ? "Ücretsiz hesabınızı oluşturduğunuzda çevirici açılacak."
                    : "Çeviriciyi kullanmak için TÜDAP hesabınızla giriş yapın."}
              </p>
            )}
            <p className="account-switch">
              {en
                ? join
                  ? "Already registered? "
                  : "New to TÜDAP? "
                : join
                  ? "Hesabınız var mı? "
                  : "Hesabınız yok mu? "}
              <a href={accountUrl(join ? "sign-in" : "sign-up", returnTo)}>
                {en
                  ? join
                    ? "Sign in"
                    : "Create a free account"
                  : join
                    ? "Giriş yapın"
                    : "Ücretsiz hesap oluşturun"}
              </a>
            </p>
            {children}
          </div>
        </div>
      </main>
      <SiteFooter english={en} />
    </div>
  )
}
