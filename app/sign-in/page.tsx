import { destination } from "@/lib/access-path"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { AuthForm } from "@/components/auth-form"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Giriş Yap — TÜDAP",
  robots: { index: false },
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[] }>
}) {
  const returnTo = destination((await searchParams).callbackUrl)
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) redirect(returnTo)
  return <AuthForm returnTo={returnTo} mode="sign-in" />
}
