import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { AuthForm } from '@/components/auth-form'
import { safeAuthRedirect } from '@/lib/auth-redirect'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Giriş Yap — TÜDAP',
  robots: { index: false },
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string | string[] }> }) {
  const params = await searchParams
  const redirectTo = safeAuthRedirect(params.callbackUrl)
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) redirect(redirectTo)
  return <AuthForm mode="sign-in" redirectTo={redirectTo} />
}
