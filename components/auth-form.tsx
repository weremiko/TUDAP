"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AccountFrame } from "@/components/account-frame"
import type { Destination } from "@/lib/access-path"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { getMathChallenge } from "@/app/actions/security"

export function AuthForm({ mode, returnTo }: { mode: "sign-in" | "sign-up"; returnTo: Destination }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [emailConfirmation, setEmailConfirmation] = useState("")
  const [password, setPassword] = useState("")
  const [passwordConfirmation, setPasswordConfirmation] = useState("")
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [challenge, setChallenge] = useState<{ challenge: string; question: string; signature: string } | null>(
    null,
  )
  const [challengeAnswer, setChallengeAnswer] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const en = returnTo === "/en/transcriber"
  const isSignUp = mode === "sign-up"

  useEffect(() => {
    getMathChallenge()
      .then(setChallenge)
      .catch(() => setError(en ? "Could not load verification." : "İnsan doğrulaması yüklenemedi."))
  }, [])

  const handleGoogleSignIn = async () => {
    setError(null)
    if (isSignUp && !termsAccepted) {
      setError(
        en ? "Please accept the Terms of Use." : "Kayıt olmak için Kullanım Koşulları’nı kabul etmelisiniz.",
      )
      return
    }
    setGoogleLoading(true)
    const { error: googleError } = await authClient.signIn.social({ provider: "google", callbackURL: returnTo })
    setGoogleLoading(false)
    if (googleError) setError(googleError.message ?? "Google ile giriş yapılamadı.")
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const allowedEmail =
      /@(gmail\.com|googlemail\.com|yahoo\.com|outlook\.com|hotmail\.com|proton\.me|protonmail\.com|dilbilim\.org\.tr|[a-z0-9-]+\.edu\.tr)$/i.test(
        email.trim(),
      )
    if (isSignUp && email.trim().toLowerCase() !== emailConfirmation.trim().toLowerCase()) {
      setError(en ? "The email addresses do not match." : "E-posta adresleri eşleşmiyor.")
      return
    }
    if (isSignUp && !allowedEmail) {
      setError(
        en
          ? "Please use a supported email provider or an edu.tr address."
          : "Yalnızca bilinen e-posta sağlayıcıları ve edu.tr adresleriyle kayıt olunabilir.",
      )
      return
    }
    if (isSignUp && password !== passwordConfirmation) {
      setError(en ? "The passwords do not match." : "Şifreler eşleşmiyor.")
      return
    }
    if (isSignUp && !termsAccepted) {
      setError(
        en ? "Please accept the Terms of Use." : "Kayıt olmak için Kullanım Koşulları’nı kabul etmelisiniz.",
      )
      return
    }
    if (!challenge || !challengeAnswer.trim()) {
      setError(en ? "Please answer the question." : "Lütfen matematik sorusunu yanıtlayın.")
      return
    }
    setLoading(true)

    const { error } = isSignUp
      ? await authClient.signUp.email({
          email,
          password,
          name,
          emailConfirmation,
          passwordConfirmation,
          acceptTerms: termsAccepted,
          challenge: challenge.challenge,
          challengeSignature: challenge.signature,
          challengeAnswer,
        } as never)
      : await authClient.signIn.email({
          email,
          password,
          challenge: challenge.challenge,
          challengeSignature: challenge.signature,
          challengeAnswer,
        } as never)

    setLoading(false)

    if (error) {
      setError(error.message ?? "Bir hata oluştu.")
      return
    }

    window.location.replace(returnTo)
  }

  return (
    <AccountFrame mode={mode} returnTo={returnTo}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {isSignUp && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">{en ? "Full name" : "Ad Soyad"}</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
              placeholder={en ? "Enter your full name" : "Adınızı girin"}
            />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">{en ? "Email" : "E-posta"}</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="ornek@eposta.com"
          />
        </div>
        {isSignUp && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="emailConfirmation">{en ? "Confirm email" : "E-posta tekrar"}</Label>
            <Input
              id="emailConfirmation"
              type="email"
              value={emailConfirmation}
              onChange={(e) => setEmailConfirmation(e.target.value)}
              required
              autoComplete="email"
              placeholder={en ? "Enter your email again" : "E-posta adresinizi tekrar girin"}
            />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">{en ? "Password" : "Şifre"}</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            placeholder={en ? "At least 8 characters" : "En az 8 karakter"}
          />
        </div>
        {isSignUp && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="passwordConfirmation">{en ? "Confirm password" : "Şifre tekrar"}</Label>
            <Input
              id="passwordConfirmation"
              type="password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder={en ? "Enter your password again" : "Şifrenizi tekrar girin"}
            />
          </div>
        )}
        <div className="flex items-center gap-2">
          <Label htmlFor="challengeAnswer" className="whitespace-nowrap">
            {challenge?.question ?? (en ? "Loading…" : "Soru yükleniyor…")}
          </Label>
          <Input
            id="challengeAnswer"
            type="text"
            inputMode="numeric"
            value={challengeAnswer}
            onChange={(e) => setChallengeAnswer(e.target.value)}
            required
            placeholder={en ? "Answer" : "Cevap"}
            className="max-w-24"
          />
        </div>

        {isSignUp && (
          <label
            htmlFor="termsAccepted"
            className="flex items-start gap-2.5 text-sm leading-6 text-muted-foreground"
          >
            <input
              id="termsAccepted"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              required
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            {en ? (
              <span>
                I accept the{" "}
                <Link href="/en/terms-of-use" target="_blank">
                  Terms of Use
                </Link>
                . See our{" "}
                <Link href="/en/privacy-policy" target="_blank">
                  Privacy Policy
                </Link>{" "}
                for information about personal data.
              </span>
            ) : (
              <span>
                <Link
                  href="/kullanim-kosullari"
                  target="_blank"
                  className="text-foreground underline underline-offset-4"
                >
                  Kullanım Koşulları
                </Link>
                ’nı kabul ediyorum.{" "}
                <Link
                  href="/gizlilik-politikasi"
                  target="_blank"
                  className="text-foreground underline underline-offset-4"
                >
                  Gizlilik Politikası
                </Link>
                kişisel verilerin işlenmesi hakkında bilgi verir.
              </span>
            )}
          </label>
        )}

        {error && (
          <p
            className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2"
            role="alert"
          >
            {error}
          </p>
        )}

        <Button type="submit" disabled={loading} className="w-full mt-1">
          {en
            ? loading
              ? "Please wait…"
              : isSignUp
                ? "Create account"
                : "Sign in"
            : loading
              ? "Lütfen bekleyin…"
              : isSignUp
                ? "Kayıt Ol"
                : "Giriş Yap"}
        </Button>
      </form>
      <div className="flex items-center gap-3 my-5">
        {" "}
        <div className="h-px flex-1 bg-border" />{" "}
        <span className="text-xs text-muted-foreground">{en ? "or" : "veya"}</span>{" "}
        <div className="h-px flex-1 bg-border" />{" "}
      </div>{" "}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={googleLoading}
        onClick={handleGoogleSignIn}
      >
        {" "}
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none">
          {" "}
          <path
            d="M21.35 12.18c0-.64-.06-1.26-.17-1.85H12v3.5h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.69 2.91-4.19 2.91-7.03Z"
            fill="#4285F4"
          />{" "}
          <path
            d="M12 21.72c2.63 0 4.84-.87 6.45-2.35l-3.14-2.44c-.87.58-1.98.93-3.31.93-2.54 0-4.69-1.71-5.46-4.02H3.31v2.51A9.72 9.72 0 0 0 12 21.72Z"
            fill="#34A853"
          />{" "}
          <path
            d="M6.54 13.84A5.84 5.84 0 0 1 6.23 12c0-.64.11-1.26.31-1.84V7.65H3.31A9.72 9.72 0 0 0 2.28 12c0 1.57.38 3.05 1.03 4.35l3.23-2.51Z"
            fill="#FBBC05"
          />{" "}
          <path
            d="M12 6.14c1.43 0 2.71.49 3.72 1.45l2.79-2.79A9.35 9.35 0 0 0 12 2.28a9.72 9.72 0 0 0-8.69 5.37l3.23 2.51C7.31 7.85 9.46 6.14 12 6.14Z"
            fill="#EA4335"
          />{" "}
        </svg>{" "}
        {en
          ? googleLoading
            ? "Connecting…"
            : "Continue with Google"
          : googleLoading
            ? "Google ile bağlanılıyor…"
            : "Google ile devam et"}{" "}
      </Button>
    </AccountFrame>
  )
}
