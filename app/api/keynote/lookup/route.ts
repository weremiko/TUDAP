import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { keynoteRegistrations, user } from '@/lib/db/schema'
import { ensureKeynoteTable } from '@/lib/keynote'

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: 'Yetkisiz.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }

  const [currentUser] = await db.select({ role: user.role })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)
  if (currentUser?.role !== 'admin' && currentUser?.role !== 'moderator') {
    return NextResponse.json({ error: 'Bu işlem için yetkiniz yok.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
  }

  const rawBody = await request.text()
  if (rawBody.length > 1_000) {
    return NextResponse.json({ error: 'İstek gövdesi çok büyük.' }, { status: 413, headers: { 'Cache-Control': 'no-store' } })
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody) as unknown
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }

  const email = typeof body === 'object' && body !== null && 'email' in body
    ? body.email
    : null
  if (
    typeof email !== 'string'
    || email.trim().length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return NextResponse.json({ error: 'Geçerli bir e-posta adresi girin.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }

  await ensureKeynoteTable()
  const [registration] = await db.select({
    firstName: keynoteRegistrations.firstName,
    lastName: keynoteRegistrations.lastName,
    email: keynoteRegistrations.email,
    department: keynoteRegistrations.department,
    institution: keynoteRegistrations.institution,
    role: keynoteRegistrations.role,
    createdAt: keynoteRegistrations.createdAt,
    checkedInAt: keynoteRegistrations.checkedInAt,
  }).from(keynoteRegistrations)
    .where(eq(keynoteRegistrations.email, email.trim().toLowerCase()))
    .limit(1)

  if (!registration) {
    return NextResponse.json({ error: 'Bu e-posta adresiyle eşleşen bir kayıt bulunamadı.' }, {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    })
  }

  return NextResponse.json({ registration }, { headers: { 'Cache-Control': 'no-store' } })
}
