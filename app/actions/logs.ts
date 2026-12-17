"use server"

import { db } from "@/lib/db"
import { turkishToIPA } from "@/lib/turkish-to-ipa"
import { customTranscriptions, moderatorActionLogs, queryLogs, user } from "@/lib/db/schema"
import { desc, count, ilike, or, and, gte, eq, sql } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { ensureModeratorAuditTable } from "@/lib/moderator-audit"

const MEMBER_MINUTE_LIMIT = 60

let queryRateColumnsReady: Promise<void> | null = null

export async function ensureQueryRateColumns() {
  if (!queryRateColumnsReady) {
    queryRateColumnsReady = db
      .execute(
        sql`
      ALTER TABLE query_logs
        ADD COLUMN IF NOT EXISTS ip_address TEXT,
        ADD COLUMN IF NOT EXISTS user_id TEXT
    `,
      )
      .then(() => undefined)
  }
  await queryRateColumnsReady
}

function getClientIp(requestHeaders: Headers): string {
  return (
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "unknown"
  )
}

async function getUserRole(userId: string): Promise<string | null> {
  const [account] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1)
  return account?.role ?? null
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error("Unauthorized")
  const [u] = await db.select({ role: user.role }).from(user).where(eq(user.id, session.user.id)).limit(1)
  if (!u || u.role !== "admin") throw new Error("Forbidden")
}

export async function getQueryLogsAdmin(page: number, search: string) {
  await requireAdmin()
  const PER_PAGE = 20
  const offset = (page - 1) * PER_PAGE

  const where = search
    ? or(ilike(queryLogs.inputText, `%${search}%`), ilike(queryLogs.ipaOutput, `%${search}%`))
    : undefined

  const [rows, [{ total }]] = await Promise.all([
    db.select().from(queryLogs).where(where).orderBy(desc(queryLogs.createdAt)).limit(PER_PAGE).offset(offset),
    db.select({ total: count() }).from(queryLogs).where(where),
  ])

  return { rows, total: Number(total), pages: Math.max(1, Math.ceil(Number(total) / PER_PAGE)) }
}

export async function clearAllQueryLogs() {
  await requireAdmin()
  await db.delete(queryLogs)
}

export async function getLogStats() {
  await requireAdmin()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const [[{ total }], [{ todayCount }]] = await Promise.all([
    db.select({ total: count() }).from(queryLogs),
    db.select({ todayCount: count() }).from(queryLogs).where(gte(queryLogs.createdAt, today)),
  ])
  return { total: Number(total), today: Number(todayCount) }
}

export async function getModeratorActionLogs(page = 1) {
  await requireAdmin()
  await ensureModeratorAuditTable()
  const perPage = 25
  const safePage = Math.max(1, Math.floor(page))
  const offset = (safePage - 1) * perPage
  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(moderatorActionLogs)
      .orderBy(desc(moderatorActionLogs.createdAt))
      .limit(perPage)
      .offset(offset),
    db.select({ total: count() }).from(moderatorActionLogs),
  ])
  return { rows, total: Number(total), pages: Math.max(1, Math.ceil(Number(total) / perPage)) }
}

type TranscriptionMode = "narrow" | "broad" | "traditional"

function getTranscriptionOptions(mode: TranscriptionMode) {
  return {
    broad: mode !== "narrow",
    rules:
      mode === "traditional"
        ? { allophones: false, assimilation: true, aspiration: false, stress: false }
        : undefined,
  }
}

// Authenticate each conversion, including requests from an already-open tab.
export async function transcribe(text: string, mode: TranscriptionMode, viewer: string) {
  const requestHeaders = await headers()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session?.user || session.user.id !== viewer) return { status: "auth" } as const
  const userId = session.user.id
  if (typeof text !== "string" || !["broad", "narrow", "traditional"].includes(mode))
    return { status: "invalid" } as const
  const clean = text.trim()
  if (!clean || clean.split(/\s+/).length > 3 || /[<>]/.test(clean)) return { status: "invalid" } as const
  await ensureQueryRateColumns()
  const role = await getUserRole(userId)
  if (role !== "admin" && role !== "moderator") {
    const [{ minuteCount }] = await db
      .select({ minuteCount: count() })
      .from(queryLogs)
      .where(and(eq(queryLogs.userId, userId), gte(queryLogs.createdAt, new Date(Date.now() - 60000))))
    if (Number(minuteCount) >= MEMBER_MINUTE_LIMIT) return { status: "limit" } as const
  }
  const rules = await db
    .select({ input: customTranscriptions.input, output: customTranscriptions.output })
    .from(customTranscriptions)
    .orderBy(desc(customTranscriptions.createdAt))
    .catch((error:unknown) => {
      // Older installations may not yet have a custom transcription table.
      if ((error as {cause?:{code?:string}})?.cause?.code === "42P01") return []
      throw error
    })
  // Apply custom transcriptions BEFORE IPA conversion:
  // Split input into tokens, if a token matches a custom rule use that output directly,
  // otherwise run it through turkishToIPA normally.
  let ipa: string
  if (rules.length > 0) {
    const customMap = new Map(rules.map((c) => [c.input.toLowerCase().trim(), c.output]))
    const tokens = clean.split(/(\s+|[.,!?;:—\-()'"«»""])/g)
    ipa = tokens
      .map((token) => {
        if (!token) return ""
        // Keep punctuation/whitespace as-is
        if (token.match(/^[\s.,!?;:—\-()'"«»""]+$/)) return token
        const key = token.toLowerCase()
        if (customMap.has(key)) {
          return customMap.get(key)!
        }
        return turkishToIPA(token, getTranscriptionOptions(mode))
      })
      .join("")
  } else {
    ipa = turkishToIPA(clean, getTranscriptionOptions(mode))
  }

  try {
    await db.insert(queryLogs).values({
      inputText: clean,
      ipaOutput: ipa,
      charCount: clean.length,
      transcriptionType: mode === "broad" ? "broad" : "narrow",
      ipAddress: getClientIp(requestHeaders),
      userId,
    })
  } catch {
    console.error("Transcription logging failed")
  }
  return { status: "ok", ipa } as const
}

export async function exportQueryLogs(format: "csv" | "json") {
  await requireAdmin()
  const rows = await db.select().from(queryLogs).orderBy(desc(queryLogs.createdAt))

  if (format === "json") {
    return JSON.stringify(rows, null, 2)
  }

  // CSV format
  const headers = ["ID", "Giriş", "IPA Çıktısı", "Tür", "Karakter", "Tarih"]
  const csvRows = rows.map((r) => [
    r.id,
    `"${(r.inputText || "").replace(/"/g, '""')}"`,
    `"${(r.ipaOutput || "").replace(/"/g, '""')}"`,
    r.transcriptionType,
    r.charCount,
    r.createdAt.toISOString(),
  ])

  const csv = [headers, ...csvRows].map((row) => row.join(",")).join("\n")
  return csv
}
