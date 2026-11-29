import { pgTable, text, timestamp, boolean, serial, integer, date, jsonb } from 'drizzle-orm/pg-core'

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('user'),
  profileSlug: text('profile_slug'),
  blueVerified: boolean('blue_verified').notNull().default(false),
  points: integer('points').notNull().default(0),
  institution: text('institution'),
  bio: text('bio'),
  websiteUrl: text('website_url'),
  profileVisibility: boolean('profile_visibility').notNull().default(true),
  teamRole: text('team_role'),
  teamOrder: integer('team_order').notNull().default(0),
  teamVisible: boolean('team_visible').notNull().default(false),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const userFollows = pgTable('user_follows', {
  followerId: text('follower_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  followingId: text('following_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- App tables ------------------------------------------------------------

export const glossaryEntries = pgTable('glossary_entries', {
  id: serial('id').primaryKey(),
  term: text('term').notNull(),
  phonetic: text('phonetic').notNull().default(''),
  category: text('category').notNull().default('Genel Dilbilim'),
  definition: text('definition').notNull(),
  englishEquivalent: text('english_equivalent').notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const queryLogs = pgTable('query_logs', {
  id: serial('id').primaryKey(),
  inputText: text('input_text').notNull(),
  ipaOutput: text('ipa_output').notNull(),
  transcriptionType: text('transcription_type').notNull().default('broad'),
  charCount: integer('char_count').notNull().default(0),
  ipAddress: text('ip_address'),
  userId: text('user_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const moderatorActionLogs = pgTable('moderator_action_logs', {
  id: serial('id').primaryKey(),
  actorId: text('actor_id').notNull(),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  entityId: text('entity_id'),
  summary: text('summary').notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const keynoteRegistrations = pgTable('keynote_registrations', {
  id: text('id').primaryKey(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull().unique(),
  department: text('department').notNull(),
  institution: text('institution').notNull(),
  role: text('role').notNull(),
  consent: boolean('consent').notNull(),
  consentVersion: text('consent_version').notNull(),
  consentedAt: timestamp('consented_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
})

export const errorReports = pgTable('error_reports', {
  id: serial('id').primaryKey(),
  message: text('message').notNull(),
  userEmail: text('user_email').notNull().default('anonymous'),
  url: text('url').notNull().default(''),
  errorWord: text('error_word').notNull().default(''),
  userId: text('user_id'),
  reportType: text('report_type').notNull().default('error'),
  pointsAwarded: boolean('points_awarded').notNull().default(false),
  resolved: boolean('resolved').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const blogPosts = pgTable('blog_posts', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  content: text('content').notNull().default(''),
  excerpt: text('excerpt').notNull().default(''),
  authorId: text('author_id').notNull(),
  authorName: text('author_name').notNull().default(''),
  tags: text('tags').notNull().default(''),
  contentType: text('content_type').notNull().default('article'),
  mediaUrl: text('media_url'),
  published: boolean('published').notNull().default(false),
  submissionStatus: text('submission_status').notNull().default('approved'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const customTranscriptions = pgTable('custom_transcriptions', {
  id: serial('id').primaryKey(),
  input: text('input').notNull().unique(),
  output: text('output').notNull(),
  category: text('category').notNull().default('exception'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const pageSections = pgTable('page_sections', {
  id: serial('id').primaryKey(),
  page: text('page').notNull(),
  key: text('key').notNull(),
  label: text('label').notNull(),
  content: text('content').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  eventType: text('event_type').notNull().default('seminar'),
  date: timestamp('date').notNull(),
  location: text('location').notNull().default(''),
  organizer: text('organizer').notNull().default(''),
  url: text('url').notNull().default(''),
  tags: text('tags').notNull().default(''),
  endDate: timestamp('end_date'),
  createdById: text('created_by_id').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull().default(''),
  linkLabel: text('link_label'),
  linkUrl: text('link_url'),
  startsAt: timestamp('starts_at').notNull(),
  endsAt: timestamp('ends_at'),
  active: boolean('active').notNull().default(true),
  createdById: text('created_by_id').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull().default(''),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const maintenanceAuditLogs = pgTable('maintenance_audit_logs', {
  id: serial('id').primaryKey(),
  actorId: text('actor_id').notNull(),
  actorName: text('actor_name').notNull(),
  enabled: boolean('enabled').notNull(),
  changedAt: timestamp('changed_at').notNull().defaultNow(),
})

export const visitorPageviews = pgTable('visitor_pageviews', {
  id: serial('id').primaryKey(),
  visitorId: text('visitor_id').notNull(),
  sessionId: text('session_id').notNull(),
  pagePath: text('page_path').notNull(),
  referrerHost: text('referrer_host'),
  deviceType: text('device_type').notNull(),
  browser: text('browser').notNull(),
  operatingSystem: text('operating_system').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const visitorAnalyticsBaselines = pgTable('visitor_analytics_baselines', {
  id: text('id').primaryKey(),
  periodDays: integer('period_days').notNull(),
  uniqueVisitors: integer('unique_visitors').notNull(),
  sourceNote: text('source_note').notNull(),
  periodStart: date('period_start', { mode: 'string' }),
  periodEnd: date('period_end', { mode: 'string' }),
  dailyDistribution: jsonb('daily_distribution').$type<Record<string, number>>(),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---
// Add your app tables below. Always include a plain `userId` column so queries
// can be scoped per user — the security model depends on this column existing,
// not on a foreign key. Do NOT add a foreign key constraint
// (`.references(() => user.id, ...)`) unless the user explicitly asks for
// foreign keys or referential integrity; FK constraints make iterating on the
// schema harder.
//
// Example:
//
// import { serial } from "drizzle-orm/pg-core"
//
// export const todos = pgTable("todos", {
//   id: serial("id").primaryKey(),
//   userId: text("userId").notNull(),
//   title: text("title").notNull(),
//   completed: boolean("completed").notNull().default(false),
//   createdAt: timestamp("createdAt").notNull().defaultNow(),
// })
//
// If the user asks for foreign keys, add the reference back in:
//   userId: text("userId")
//     .notNull()
//     .references(() => user.id, { onDelete: "cascade" }),
