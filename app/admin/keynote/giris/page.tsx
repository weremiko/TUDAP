import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"
import { KeynoteCheckIn } from "@/components/admin/keynote-check-in"
import { KeynoteEmailLookup } from "@/components/admin/keynote-email-lookup"

export const metadata = {
  title: "KEYNOTE Giriş — TÜDAP Admin",
  robots: { index: false, follow: false },
}

export default async function AdminKeynoteCheckInPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in?callbackUrl=/admin/keynote/giris")

  const [currentUser] = await db.select({ role: user.role })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)
  if (currentUser?.role !== "admin" && currentUser?.role !== "moderator") redirect("/admin")

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-7">
      <header>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Etkinlik yönetimi</p>
        <h1 className="font-serif text-3xl font-bold tracking-tight">KEYNOTE’26 katılımcı girişi</h1>
        <p className="mt-2 text-sm text-muted-foreground">Bilet QR kodunu doğrulayın veya katılımcıyı e-posta adresiyle arayın.</p>
      </header>
      <KeynoteCheckIn />
      <KeynoteEmailLookup />
    </div>
  )
}
