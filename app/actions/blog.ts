'use server'

import { db } from '@/lib/db'
import { blogPosts, user } from '@/lib/db/schema'
import { eq, desc, count, and, ilike, or } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { sql } from 'drizzle-orm'
import { recordModeratorAction } from '@/lib/moderator-audit'
import { getUploadedContentPath, isContentType, isUploadedContentPath, type ContentType } from '@/lib/content-media'

let submissionColumnReady: Promise<void> | null = null
function ensureSubmissionColumn() {
  if (!submissionColumnReady) {
    submissionColumnReady = db.execute(sql`
      ALTER TABLE blog_posts
        ADD COLUMN IF NOT EXISTS submission_status TEXT NOT NULL DEFAULT 'approved',
        ADD COLUMN IF NOT EXISTS content_type TEXT NOT NULL DEFAULT 'article',
        ADD COLUMN IF NOT EXISTS media_url TEXT
    `).then(() => undefined)
  }
  return submissionColumnReady
}

async function requireAdminOrModerator() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  const [u] = await db.select({ role: user.role, name: user.name })
    .from(user).where(eq(user.id, session.user.id)).limit(1)
  if (!u || (u.role !== 'admin' && u.role !== 'moderator')) throw new Error('Forbidden')
  return { userId: session.user.id, userName: u.name }
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

function validateContentMedia(contentType: ContentType | undefined, rawMediaUrl: string | undefined) {
  const type = contentType ?? 'article'
  const mediaUrl = rawMediaUrl?.trim() || ''
  if (!isContentType(type)) throw new Error('Geçersiz içerik türü')
  if (mediaUrl.length > 2048) throw new Error('Medya bağlantısı çok uzun')
  if (mediaUrl && !isUploadedContentPath(mediaUrl)) {
    try {
      if (new URL(mediaUrl).protocol !== 'https:') throw new Error()
    } catch {
      throw new Error('Medya bağlantısı https:// ile başlamalıdır')
    }
  }
  if (type !== 'article' && !mediaUrl) throw new Error('Medya içeriği için bağlantı zorunludur')
  return { contentType: type, mediaUrl: mediaUrl || null }
}

export async function getBlogPosts(page = 1, limit = 10, publishedOnly = true) {
  await ensureSubmissionColumn()
  const offset = (page - 1) * limit
  const where = publishedOnly ? and(eq(blogPosts.published, true), eq(blogPosts.submissionStatus, 'approved')) : undefined

  const [posts, [{ total }]] = await Promise.all([
    db.select().from(blogPosts)
      .where(where)
      .orderBy(desc(blogPosts.createdAt))
      .limit(limit).offset(offset),
    db.select({ total: count() }).from(blogPosts).where(where),
  ])

  return { posts, total: Number(total), pages: Math.ceil(Number(total) / limit) }
}

export async function getBlogPostBySlug(slug: string) {
  await ensureSubmissionColumn()
  const [post] = await db.select().from(blogPosts)
    .where(eq(blogPosts.slug, slug)).limit(1)
  return post ?? null
}

export async function getRelatedBlogPostsForTerm(term: string) {
  await ensureSubmissionColumn()
  const search = term.trim()
  if (!search) return []

  const pattern = `%${search}%`
  return db.select({
    title: blogPosts.title,
    slug: blogPosts.slug,
    excerpt: blogPosts.excerpt,
    createdAt: blogPosts.createdAt,
  }).from(blogPosts)
    .where(and(
      eq(blogPosts.published, true),
      eq(blogPosts.submissionStatus, 'approved'),
      or(
        ilike(blogPosts.title, pattern),
        ilike(blogPosts.excerpt, pattern),
        ilike(blogPosts.tags, pattern),
        ilike(blogPosts.content, pattern),
      ),
    ))
    .orderBy(desc(blogPosts.createdAt))
    .limit(5)
}

export async function getAdminBlogPosts(page = 1, limit = 20) {
  await requireAdminOrModerator()
  await ensureSubmissionColumn()
  const offset = (page - 1) * limit
  const [posts, [{ total }]] = await Promise.all([
    db.select().from(blogPosts).orderBy(desc(blogPosts.createdAt)).limit(limit).offset(offset),
    db.select({ total: count() }).from(blogPosts),
  ])
  return { posts, total: Number(total), pages: Math.ceil(Number(total) / limit) }
}

export async function getAdminBlogPostsByStatus(status: 'pending' | 'draft' | 'published') {
  await requireAdminOrModerator()
  await ensureSubmissionColumn()
  const where = status === 'pending'
    ? eq(blogPosts.submissionStatus, 'pending')
    : status === 'published'
      ? and(eq(blogPosts.submissionStatus, 'approved'), eq(blogPosts.published, true))
      : and(eq(blogPosts.submissionStatus, 'approved'), eq(blogPosts.published, false))
  return db.select().from(blogPosts).where(where).orderBy(desc(blogPosts.createdAt))
}

export async function createBlogPost(data: {
  title: string
  content: string
  excerpt: string
  published: boolean
  authorName?: string
  tags?: string
  contentType?: ContentType
  mediaUrl?: string
}) {
  await ensureSubmissionColumn()
  const { userId, userName } = await requireAdminOrModerator()

  if (!data.title.trim()) throw new Error('Başlık boş olamaz')
  if (!data.content.trim()) throw new Error('İçerik boş olamaz')
  const media = validateContentMedia(data.contentType, data.mediaUrl)

  let slug = generateSlug(data.title)
  const existing = await db.select({ id: blogPosts.id })
    .from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1)
  if (existing.length > 0) slug = `${slug}-${Date.now()}`

  const [post] = await db.insert(blogPosts).values({
    title: data.title.trim(),
    slug,
    content: data.content.trim(),
    excerpt: data.excerpt.trim(),
    authorId: userId,
    authorName: data.authorName?.trim() || userName,
    tags: data.tags?.trim() || '',
    ...media,
    published: data.published,
  }).returning()

  await recordModeratorAction(userId, 'create', 'content', post.id, post.title)

  revalidatePath('/blog')
  revalidatePath('/admin/blog')
  return post
}

export async function updateBlogPost(id: number, data: {
  title: string
  content: string
  excerpt: string
  published: boolean
  authorName?: string
  tags?: string
  contentType?: ContentType
  mediaUrl?: string
}) {
  const { userId, userName } = await requireAdminOrModerator()
  await ensureSubmissionColumn()

  if (!data.title.trim()) throw new Error('Başlık boş olamaz')
  const media = validateContentMedia(data.contentType, data.mediaUrl)

  await db.update(blogPosts).set({
    title: data.title.trim(),
    content: data.content.trim(),
    excerpt: data.excerpt.trim(),
    authorName: data.authorName?.trim() || userName,
    tags: data.tags?.trim() || '',
    ...media,
    published: data.published,
    updatedAt: new Date(),
  }).where(eq(blogPosts.id, id))

  await recordModeratorAction(userId, 'update', 'content', id, data.title.trim())

  revalidatePath('/blog')
  revalidatePath('/admin/blog')
}

export async function toggleBlogPostPublished(id: number, published: boolean) {
  const { userId } = await requireAdminOrModerator()
  await db.update(blogPosts).set({ published, updatedAt: new Date() })
    .where(eq(blogPosts.id, id))
  await recordModeratorAction(userId, published ? 'publish' : 'unpublish', 'content', id)
  revalidatePath('/blog')
  revalidatePath('/admin/blog')
}

export async function deleteBlogPost(id: number) {
  const { userId } = await requireAdminOrModerator()
  await db.delete(blogPosts).where(eq(blogPosts.id, id))
  await recordModeratorAction(userId, 'delete', 'content', id)
  revalidatePath('/blog')
  revalidatePath('/admin/blog')
}

export async function submitBlogApplication(data: { title: string; content: string; excerpt: string; tags?: string; contentType?: ContentType; mediaUrl?: string }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Oturum açmanız gerekiyor')
  await ensureSubmissionColumn()
  if (typeof data.title !== 'string' || typeof data.content !== 'string' || typeof data.excerpt !== 'string' ||
    (typeof data.tags !== 'undefined' && typeof data.tags !== 'string')) throw new Error('Geçersiz başvuru verisi')
  const title = data.title.trim()
  const content = data.content.trim()
  const excerpt = data.excerpt.trim()
  const tags = data.tags?.trim() || ''
  const media = validateContentMedia(data.contentType, data.mediaUrl)
  const uploadedPath = media.mediaUrl ? getUploadedContentPath(media.mediaUrl) : null
  if (uploadedPath && !uploadedPath.startsWith(`uploads/${session.user.id}/`)) {
    throw new Error('Bu yüklenen dosya hesabınıza ait değil')
  }
  if (!title || !content) throw new Error('Başlık ve içerik zorunludur')
  if (title.length > 200 || content.length > 50_000 || excerpt.length > 500 || tags.length > 500) {
    throw new Error('Başvuru alanlarından biri çok uzun')
  }
  const [author] = await db.select({ name: user.name }).from(user).where(eq(user.id, session.user.id)).limit(1)
  if (!author) throw new Error('Kullanıcı bulunamadı')
  let slug = generateSlug(title)
  const existing = await db.select({ id: blogPosts.id }).from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1)
  if (existing.length > 0) slug = `${slug}-${Date.now()}`
  const [post] = await db.insert(blogPosts).values({
    title, slug, content, excerpt,
    authorId: session.user.id, authorName: author.name, tags,
    ...media, published: false, submissionStatus: 'pending',
  }).returning()
  await recordModeratorAction(session.user.id, 'submit', 'content', post.id, title)
  revalidatePath('/admin/blog')
  return post
}

export async function setBlogSubmissionStatus(id: number, status: 'pending' | 'approved' | 'rejected') {
  const { userId } = await requireAdminOrModerator()
  await ensureSubmissionColumn()
  await db.update(blogPosts).set({ submissionStatus: status, published: status === 'approved', updatedAt: new Date() }).where(eq(blogPosts.id, id))
  await recordModeratorAction(userId, `submission-${status}`, 'content', id)
  revalidatePath('/blog')
  revalidatePath('/admin/blog')
}
