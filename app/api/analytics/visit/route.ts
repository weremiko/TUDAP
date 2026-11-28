import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { visitorPageviews } from '@/lib/db/schema'
import { ensureVisitorAnalyticsTable } from '@/lib/visitor-analytics'

const VISITOR_COOKIE = 'tudap_visitor'
const SESSION_COOKIE = 'tudap_visit_session'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function classifyDevice(userAgent: string) {
  if (/ipad|tablet/i.test(userAgent)) return 'Tablet'
  if (/mobile|android|iphone|ipod/i.test(userAgent)) return 'Mobil'
  return 'Masaüstü'
}

function classifyBrowser(userAgent: string) {
  if (/edg\//i.test(userAgent)) return 'Edge'
  if (/opr\/|opera/i.test(userAgent)) return 'Opera'
  if (/firefox\//i.test(userAgent)) return 'Firefox'
  if (/chrome\//i.test(userAgent) && !/chromium/i.test(userAgent)) return 'Chrome'
  if (/safari\//i.test(userAgent) && !/chrome\//i.test(userAgent)) return 'Safari'
  return 'Diğer'
}

function classifyOperatingSystem(userAgent: string) {
  if (/windows/i.test(userAgent)) return 'Windows'
  if (/ipad|iphone|ipod/i.test(userAgent)) return 'iOS'
  if (/android/i.test(userAgent)) return 'Android'
  if (/macintosh|mac os/i.test(userAgent)) return 'macOS'
  if (/linux/i.test(userAgent)) return 'Linux'
  return 'Diğer'
}

function getExternalReferrer(request: NextRequest) {
  const referer = request.headers.get('referer')
  if (!referer) return null

  try {
    const host = new URL(referer).hostname.toLowerCase()
    if (host === request.nextUrl.hostname.toLowerCase()) return null
    return host.replace(/^www\./, '').slice(0, 253)
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Geçersiz istek kaynağı.' }, { status: 403 })
  }

  const reader = request.body?.getReader()
  if (!reader) {
    return NextResponse.json({ error: 'İstek gövdesi boş.' }, { status: 400 })
  }

  const decoder = new TextDecoder()
  let rawBody = ''
  let bodySize = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bodySize += value.byteLength
      if (bodySize > 2_000) {
        await reader.cancel()
        return NextResponse.json({ error: 'İstek gövdesi çok büyük.' }, { status: 413 })
      }
      rawBody += decoder.decode(value, { stream: true })
    }
    rawBody += decoder.decode()
  } finally {
    reader.releaseLock()
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody) as unknown
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 })
  }

  const path = typeof body === 'object' && body !== null && 'path' in body
    ? body.path
    : null
  if (
    typeof path !== 'string'
    || !path.startsWith('/')
    || path.startsWith('//')
    || path.length > 500
    || /[\u0000-\u001f]/.test(path)
    || path === '/admin'
    || path.startsWith('/admin/')
    || path.startsWith('/api/')
  ) {
    return NextResponse.json({ error: 'Geçersiz sayfa yolu.' }, { status: 400 })
  }

  await ensureVisitorAnalyticsTable()
  const existingVisitor = request.cookies.get(VISITOR_COOKIE)?.value
  const existingSession = request.cookies.get(SESSION_COOKIE)?.value
  const visitorId = existingVisitor && UUID_PATTERN.test(existingVisitor) ? existingVisitor : randomUUID()
  const sessionId = existingSession && UUID_PATTERN.test(existingSession) ? existingSession : randomUUID()
  const userAgent = request.headers.get('user-agent') ?? ''

  await db.insert(visitorPageviews).values({
    visitorId,
    sessionId,
    pagePath: path,
    referrerHost: getExternalReferrer(request),
    deviceType: classifyDevice(userAgent),
    browser: classifyBrowser(userAgent),
    operatingSystem: classifyOperatingSystem(userAgent),
  })

  const response = new NextResponse(null, { status: 204 })
  const secure = process.env.NODE_ENV === 'production'
  if (visitorId !== existingVisitor) {
    response.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
  }
  response.cookies.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 30 * 60,
  })
  response.headers.set('Cache-Control', 'no-store')
  return response
}

export async function DELETE(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Geçersiz istek kaynağı.' }, { status: 403 })
  }

  const response = new NextResponse(null, { status: 204 })
  response.cookies.delete(VISITOR_COOKIE)
  response.cookies.delete(SESSION_COOKIE)
  response.headers.set('Cache-Control', 'no-store')
  return response
}
