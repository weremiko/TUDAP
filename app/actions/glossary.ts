'use server'

import { db } from '@/lib/db'
import { glossaryEntries, user } from '@/lib/db/schema'
import { eq, ne, ilike, or, desc, count, and, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { recordModeratorAction } from '@/lib/moderator-audit'
import { createGlossarySlug, getGlossaryIdFromSlug } from '@/lib/glossary-slug'

async function requireAdminOrModerator() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  const [u] = await db.select({ role: user.role }).from(user).where(eq(user.id, session.user.id)).limit(1)
  if (!u || (u.role !== 'admin' && u.role !== 'moderator')) throw new Error('Forbidden')
  return session.user
}

function normalizeTerm(value: string) {
  return value.trim().toLocaleLowerCase('tr-TR').replace(/ı/g, 'i')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ')
}

function levenshteinDistance(left: string, right: string) {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)
  for (let row = 1; row <= left.length; row++) {
    const current = [row]
    for (let column = 1; column <= right.length; column++) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
      )
    }
    previous = current
  }
  return previous[right.length]
}

export async function getGlossaryPage(page: number, category: string, search: string) {
  const PER_PAGE = 20
  const offset = (page - 1) * PER_PAGE

  const catClause  = category && category !== 'Tümü' ? eq(glossaryEntries.category, category) : undefined
  const srchClause = search
    ? or(ilike(glossaryEntries.term, `%${search}%`), ilike(glossaryEntries.definition, `%${search}%`))
    : undefined
  const where = catClause && srchClause ? and(catClause, srchClause) : (catClause ?? srchClause)

  const relevanceOrder = search
    ? sql`CASE
        WHEN lower(${glossaryEntries.term}) = lower(${search}) THEN 0
        WHEN lower(${glossaryEntries.term}) LIKE lower(${`${search}%`}) THEN 1
        WHEN lower(${glossaryEntries.term}) LIKE lower(${`%${search}%`}) THEN 2
        ELSE 3
      END`
    : glossaryEntries.term

  const [rows, [{ total }]] = await Promise.all([
    db.select().from(glossaryEntries)
      .where(where)
      .orderBy(relevanceOrder, glossaryEntries.term)
      .limit(PER_PAGE)
      .offset(offset),
    db.select({ total: count() }).from(glossaryEntries).where(where),
  ])

  let suggestions: string[] = []
  const normalizedSearch = normalizeTerm(search)
  if (Number(total) === 0 && normalizedSearch.length > 0 && normalizedSearch.length <= 60) {
    const candidates = await db.select({ term: glossaryEntries.term }).from(glossaryEntries).where(catClause)
    const maxDistance = normalizedSearch.length <= 4 ? 1 : normalizedSearch.length <= 9 ? 2 : 3
    suggestions = candidates
      .map(({ term }) => ({ term, distance: levenshteinDistance(normalizeTerm(term), normalizedSearch) }))
      .filter(({ distance }) => distance <= maxDistance)
      .sort((left, right) => left.distance - right.distance || left.term.localeCompare(right.term, 'tr-TR'))
      .slice(0, 3)
      .map(({ term }) => term)
  }

  return { rows, total: Number(total), pages: Math.max(1, Math.ceil(Number(total) / PER_PAGE)), suggestions }
}

export async function getGlossaryCategories() {
  const rows = await db
    .selectDistinct({ category: glossaryEntries.category })
    .from(glossaryEntries)
    .orderBy(glossaryEntries.category)
  return ['Tümü', ...rows.map((r) => r.category)]
}

async function resolveGlossaryDefinition(
  definition: string,
  visitedIds: Set<number>,
  depth = 0,
): Promise<string> {
  const reference = definition.match(/^(?:bkz\.?|bakınız)\s+(.+?)[.!?]*$/i)?.[1]?.trim()
  if (!reference || depth >= 5) return definition

  const [entry] = await db.select({
    id: glossaryEntries.id,
    definition: glossaryEntries.definition,
  }).from(glossaryEntries)
    .where(ilike(glossaryEntries.term, reference))
    .limit(1)

  if (!entry || visitedIds.has(entry.id)) return definition
  visitedIds.add(entry.id)
  return resolveGlossaryDefinition(entry.definition, visitedIds, depth + 1)
}

export async function getGlossaryEntryBySlug(slug: string) {
  const id = getGlossaryIdFromSlug(slug)
  if (id === null) return null

  const [entry] = await db.select().from(glossaryEntries)
    .where(eq(glossaryEntries.id, id))
    .limit(1)
  if (!entry) return null

  const definition = await resolveGlossaryDefinition(entry.definition, new Set([entry.id]))
  return {
    ...entry,
    resolvedDefinition: definition,
    canonicalSlug: createGlossarySlug(entry.term, entry.id),
  }
}

export async function getRelatedGlossaryEntries(id: number) {
  const [entry] = await db.select({
    category: glossaryEntries.category,
    englishEquivalent: glossaryEntries.englishEquivalent,
    definition: glossaryEntries.definition,
  }).from(glossaryEntries)
    .where(eq(glossaryEntries.id, id))
    .limit(1)
  if (!entry) return []

  const reference = entry.definition.match(/^(?:bkz\.?|bakınız)\s+(.+?)[.!?]*$/i)?.[1]?.trim()
  const sameEnglishEquivalent = entry.englishEquivalent.trim()
    ? eq(glossaryEntries.englishEquivalent, entry.englishEquivalent)
    : undefined
  const relatedCondition = or(
    eq(glossaryEntries.category, entry.category),
    sameEnglishEquivalent,
  )

  const [referenceRows, relatedRows] = await Promise.all([
    reference
      ? db.select({
          id: glossaryEntries.id,
          term: glossaryEntries.term,
          category: glossaryEntries.category,
        }).from(glossaryEntries)
          .where(and(ne(glossaryEntries.id, id), ilike(glossaryEntries.term, reference)))
          .limit(1)
      : Promise.resolve([]),
    db.select({
      id: glossaryEntries.id,
      term: glossaryEntries.term,
      category: glossaryEntries.category,
    }).from(glossaryEntries)
      .where(and(ne(glossaryEntries.id, id), relatedCondition))
      .orderBy(
        sql`CASE WHEN ${glossaryEntries.category} = ${entry.category} THEN 0 ELSE 1 END`,
        glossaryEntries.term,
      )
      .limit(6),
  ])

  const seen = new Set<number>([id])
  return [...referenceRows, ...relatedRows].filter((related) => {
    if (seen.has(related.id)) return false
    seen.add(related.id)
    return true
  }).slice(0, 6)
}

// Admin-only mutations
export async function addGlossaryEntry(data: {
  term: string
  phonetic: string
  category: string
  definition: string
  englishEquivalent: string
}) {
  const actor = await requireAdminOrModerator()
  await db.insert(glossaryEntries).values(data)
  await recordModeratorAction(actor.id, 'create', 'glossary-entry', undefined, data.term)
  revalidatePath('/terim-sozlugu')
  revalidatePath('/admin/sozluk')
  revalidatePath('/sitemap.xml')
}

export async function updateGlossaryEntry(id: number, data: {
  term?: string
  phonetic?: string
  category?: string
  definition?: string
  englishEquivalent?: string
}) {
  const actor = await requireAdminOrModerator()
  await db.update(glossaryEntries).set({ ...data, updatedAt: new Date() }).where(eq(glossaryEntries.id, id))
  await recordModeratorAction(actor.id, 'update', 'glossary-entry', id, data.term)
  revalidatePath('/terim-sozlugu')
  revalidatePath('/admin/sozluk')
  revalidatePath('/sitemap.xml')
}

export async function deleteGlossaryEntry(id: number) {
  const actor = await requireAdminOrModerator()
  await db.delete(glossaryEntries).where(eq(glossaryEntries.id, id))
  await recordModeratorAction(actor.id, 'delete', 'glossary-entry', id)
  revalidatePath('/terim-sozlugu')
  revalidatePath('/admin/sozluk')
  revalidatePath('/sitemap.xml')
}

export async function bulkImportGlossary(entries: {
  term: string
  phonetic?: string
  category: string
  definition: string
  englishEquivalent?: string
}[]) {
  const actor = await requireAdminOrModerator()
  if (!entries.length) return { inserted: 0 }
  const rows = entries.map((e) => ({
    term: e.term.trim(),
    phonetic: e.phonetic?.trim() ?? '',
    category: e.category.trim(),
    definition: e.definition.trim(),
    englishEquivalent: e.englishEquivalent?.trim() ?? '',
  }))
  await db.insert(glossaryEntries).values(rows)
  await recordModeratorAction(actor.id, 'bulk-import', 'glossary-entry', undefined, `${rows.length} kayıt`)
  revalidatePath('/terim-sozlugu')
  revalidatePath('/admin/sozluk')
  revalidatePath('/sitemap.xml')
  return { inserted: rows.length }
}

export async function getAllGlossaryAdmin(page: number, search: string) {
  await requireAdminOrModerator()
  const PER_PAGE = 20
  const offset = (page - 1) * PER_PAGE

  const where = search
    ? or(ilike(glossaryEntries.term, `%${search}%`), ilike(glossaryEntries.definition, `%${search}%`))
    : undefined

  const [rows, [{ total }]] = await Promise.all([
    db.select().from(glossaryEntries)
      .where(where)
      .orderBy(desc(glossaryEntries.createdAt))
      .limit(PER_PAGE)
      .offset(offset),
    db.select({ total: count() }).from(glossaryEntries).where(where),
  ])

  return { rows, total: Number(total), pages: Math.max(1, Math.ceil(Number(total) / PER_PAGE)) }
}
