import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"
import { getVisitorAnalytics } from "@/app/actions/analytics"
import { VisitorAnalytics } from "@/components/admin/visitor-analytics"

export default async function VisitorAnalyticsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in?callbackUrl=/admin/ziyaretci-istatistikleri")

  const [currentUser] = await db.select({ role: user.role })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)
  if (currentUser?.role !== "admin") redirect("/admin")

  const analytics = await getVisitorAnalytics(30)
  return <VisitorAnalytics initialData={analytics} />
}
