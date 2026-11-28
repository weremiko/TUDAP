import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'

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
    }).catch((error: unknown) => {
      visitorTableReady = null
      throw error
    })
  }
  return visitorTableReady
}
