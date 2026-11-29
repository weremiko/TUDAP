'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { visitorAnalyticsBaselines, visitorPageviews, user } from '@/lib/db/schema'
import { and, count, desc, eq, gte, lt, sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { ensureVisitorAnalyticsTable } from '@/lib/visitor-analytics'

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')

  const [currentUser] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)

  if (currentUser?.role !== 'admin') throw new Error('Forbidden')
}

const ALLOWED_PERIODS = [7, 30, 90] as const

export type VisitorAnalytics = Awaited<ReturnType<typeof getVisitorAnalytics>>

export async function getVisitorAnalytics(days: number) {
  await requireAdmin()
  if (!ALLOWED_PERIODS.includes(days as (typeof ALLOWED_PERIODS)[number])) {
    throw new Error('Invalid analytics period')
  }
  await ensureVisitorAnalyticsTable()

  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1))
  const previousStart = new Date(start.getTime() - days * 24 * 60 * 60 * 1000)
  const currentPeriod = gte(visitorPageviews.createdAt, start)
  const previousPeriod = and(
    gte(visitorPageviews.createdAt, previousStart),
    lt(visitorPageviews.createdAt, start),
  )

  const [summary, previousSummary, active, daily, pages, referrers, devices, browsers, operatingSystems, recent, reportedBaseline] =
    await Promise.all([
      db.select({
        pageViews: count(),
        uniqueVisitors: sql<number>`count(distinct ${visitorPageviews.visitorId})`,
        sessions: sql<number>`count(distinct ${visitorPageviews.sessionId})`,
      }).from(visitorPageviews).where(currentPeriod),
      db.select({
        pageViews: count(),
        uniqueVisitors: sql<number>`count(distinct ${visitorPageviews.visitorId})`,
      }).from(visitorPageviews).where(previousPeriod),
      db.select({
        activeVisitors: sql<number>`count(distinct ${visitorPageviews.sessionId})`,
      }).from(visitorPageviews).where(gte(visitorPageviews.createdAt, new Date(now.getTime() - 30 * 60 * 1000))),
      db.select({
        day: sql<string>`to_char(date_trunc('day', ${visitorPageviews.createdAt} AT TIME ZONE 'UTC'), 'YYYY-MM-DD')`,
        pageViews: count(),
        uniqueVisitors: sql<number>`count(distinct ${visitorPageviews.visitorId})`,
      }).from(visitorPageviews)
        .where(currentPeriod)
        .groupBy(sql`date_trunc('day', ${visitorPageviews.createdAt} AT TIME ZONE 'UTC')`)
        .orderBy(sql`date_trunc('day', ${visitorPageviews.createdAt} AT TIME ZONE 'UTC')`),
      db.select({
        name: visitorPageviews.pagePath,
        pageViews: count(),
        uniqueVisitors: sql<number>`count(distinct ${visitorPageviews.visitorId})`,
      }).from(visitorPageviews).where(currentPeriod)
        .groupBy(visitorPageviews.pagePath).orderBy(desc(count())).limit(10),
      db.select({
        name: visitorPageviews.referrerHost,
        visits: count(),
      }).from(visitorPageviews).where(currentPeriod)
        .groupBy(visitorPageviews.referrerHost).orderBy(desc(count())).limit(10),
      db.select({
        name: visitorPageviews.deviceType,
        visits: count(),
      }).from(visitorPageviews).where(currentPeriod)
        .groupBy(visitorPageviews.deviceType).orderBy(desc(count())),
      db.select({
        name: visitorPageviews.browser,
        visits: count(),
      }).from(visitorPageviews).where(currentPeriod)
        .groupBy(visitorPageviews.browser).orderBy(desc(count())).limit(8),
      db.select({
        name: visitorPageviews.operatingSystem,
        visits: count(),
      }).from(visitorPageviews).where(currentPeriod)
        .groupBy(visitorPageviews.operatingSystem).orderBy(desc(count())).limit(8),
      db.select({
        pagePath: visitorPageviews.pagePath,
        referrerHost: visitorPageviews.referrerHost,
        deviceType: visitorPageviews.deviceType,
        browser: visitorPageviews.browser,
        operatingSystem: visitorPageviews.operatingSystem,
        createdAt: visitorPageviews.createdAt,
      }).from(visitorPageviews).where(currentPeriod)
        .orderBy(desc(visitorPageviews.createdAt)).limit(20),
      db.select({
        uniqueVisitors: visitorAnalyticsBaselines.uniqueVisitors,
        sourceNote: visitorAnalyticsBaselines.sourceNote,
        periodStart: visitorAnalyticsBaselines.periodStart,
        periodEnd: visitorAnalyticsBaselines.periodEnd,
        dailyDistribution: visitorAnalyticsBaselines.dailyDistribution,
      }).from(visitorAnalyticsBaselines)
        .where(eq(visitorAnalyticsBaselines.id, 'reported-monthly-2026-11'))
        .limit(1),
    ])

  const dailyByDate = new Map(daily.map((row) => [row.day, row]))
  const timeline = Array.from({ length: days }, (_, index) => {
    const date = new Date(start.getTime() + index * 24 * 60 * 60 * 1000)
    const day = date.toISOString().slice(0, 10)
    const row = dailyByDate.get(day)
    const reportedVisitors = reportedBaseline[0]?.dailyDistribution?.[day]
    return {
      day,
      pageViews: Number(row?.pageViews ?? 0),
      uniqueVisitors: Number(row?.uniqueVisitors ?? 0),
      reportedUniqueVisitors: reportedVisitors === undefined ? null : Number(reportedVisitors),
    }
  })

  const pageViews = Number(summary[0]?.pageViews ?? 0)
  const uniqueVisitors = Number(summary[0]?.uniqueVisitors ?? 0)
  const sessions = Number(summary[0]?.sessions ?? 0)
  const previousPageViews = Number(previousSummary[0]?.pageViews ?? 0)
  const previousUniqueVisitors = Number(previousSummary[0]?.uniqueVisitors ?? 0)
  const reportedMonthlyVisitors = reportedBaseline[0]?.uniqueVisitors ?? null
  const change = (current: number, previous: number) =>
    previous === 0 ? null : Math.round(((current - previous) / previous) * 100)

  return {
    days,
    reportedMonthlyVisitors,
    reportedMonthlyVisitorsNote: reportedBaseline[0]?.sourceNote ?? null,
    reportedMonthlyPeriodStart: reportedBaseline[0]?.periodStart ?? null,
    reportedMonthlyPeriodEnd: reportedBaseline[0]?.periodEnd ?? null,
    pageViews,
    uniqueVisitors,
    sessions,
    activeVisitors: Number(active[0]?.activeVisitors ?? 0),
    pagesPerSession: sessions ? Number((pageViews / sessions).toFixed(2)) : 0,
    pageViewsChange: change(pageViews, previousPageViews),
    uniqueVisitorsChange: change(uniqueVisitors, previousUniqueVisitors),
    timeline,
    pages: pages.map((row) => ({ ...row, pageViews: Number(row.pageViews), uniqueVisitors: Number(row.uniqueVisitors) })),
    referrers: referrers.map((row) => ({ name: row.name ?? 'Doğrudan / site içi', visits: Number(row.visits) })),
    devices: devices.map((row) => ({ name: row.name, visits: Number(row.visits) })),
    browsers: browsers.map((row) => ({ name: row.name, visits: Number(row.visits) })),
    operatingSystems: operatingSystems.map((row) => ({ name: row.name, visits: Number(row.visits) })),
    recent,
  }
}
