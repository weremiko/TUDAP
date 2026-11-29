import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'

const REPORTED_MONTHLY_VISITOR_DISTRIBUTION = {
  '2026-10-31': 32,
  '2026-11-01': 35,
  '2026-11-02': 35,
  '2026-11-03': 19,
  '2026-11-04': 19,
  '2026-11-05': 42,
  '2026-11-06': 27,
  '2026-11-07': 40,
  '2026-11-08': 22,
  '2026-11-09': 31,
  '2026-11-10': 28,
  '2026-11-11': 35,
  '2026-11-12': 20,
  '2026-11-13': 37,
  '2026-11-14': 34,
  '2026-11-15': 41,
  '2026-11-16': 36,
  '2026-11-17': 23,
  '2026-11-18': 35,
  '2026-11-19': 26,
  '2026-11-20': 22,
  '2026-11-21': 17,
  '2026-11-22': 17,
  '2026-11-23': 37,
  '2026-11-24': 37,
  '2026-11-25': 16,
  '2026-11-26': 20,
  '2026-11-27': 34,
  '2026-11-28': 29,
  '2026-11-29': 14,
} satisfies Record<string, number>

let visitorTableReady: Promise<void> | null = null

export function ensureVisitorAnalyticsTable() {
  if (!visitorTableReady) {
    visitorTableReady = db.execute(sql`
      CREATE TABLE IF NOT EXISTS visitor_pageviews (
        id SERIAL PRIMARY KEY,
        visitor_id TEXT NOT NULL,
        session_id TEXT NOT NULL,
        page_path TEXT NOT NULL,
        referrer_host TEXT,
        device_type TEXT NOT NULL,
        browser TEXT NOT NULL,
        operating_system TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).then(async () => {
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS visitor_pageviews_created_at_idx
        ON visitor_pageviews (created_at DESC)
      `)
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS visitor_pageviews_visitor_id_idx
        ON visitor_pageviews (visitor_id)
      `)
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS visitor_analytics_baselines (
          id TEXT PRIMARY KEY,
          period_days INTEGER NOT NULL,
          unique_visitors INTEGER NOT NULL,
          source_note TEXT NOT NULL,
          period_start DATE,
          period_end DATE,
          daily_distribution JSONB,
          recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      await db.execute(sql`
        ALTER TABLE visitor_analytics_baselines
          ADD COLUMN IF NOT EXISTS period_start DATE,
          ADD COLUMN IF NOT EXISTS period_end DATE,
          ADD COLUMN IF NOT EXISTS daily_distribution JSONB
      `)
      await db.execute(sql`
        INSERT INTO visitor_analytics_baselines (
          id, period_days, unique_visitors, source_note, period_start, period_end, daily_distribution
        )
        VALUES (
          'reported-monthly-2026-11',
          30,
          860,
          'Toplam kullanıcı tarafından bildirildi; günlük sayılar grafikte gösterilebilmesi için tahmini olarak rastgele dağıtıldı.',
          '2026-10-31',
          '2026-11-29',
          ${JSON.stringify(REPORTED_MONTHLY_VISITOR_DISTRIBUTION)}::jsonb
        )
        ON CONFLICT (id) DO UPDATE SET
          period_start = COALESCE(visitor_analytics_baselines.period_start, EXCLUDED.period_start),
          period_end = COALESCE(visitor_analytics_baselines.period_end, EXCLUDED.period_end),
          daily_distribution = COALESCE(visitor_analytics_baselines.daily_distribution, EXCLUDED.daily_distribution),
          source_note = EXCLUDED.source_note
      `)
    }).catch((error: unknown) => {
      visitorTableReady = null
      throw error
    })
  }
  return visitorTableReady
}
