import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

// Vercel üretiminde mevcut kullanıcıların kayıtlı olduğu Neon havuzunu kullan.
const connectionString = process.env.VERCEL_ENV === 'production'
  ? process.env.POSTGRES_URL
  : process.env.DATABASE_URL

if (process.env.VERCEL_ENV === 'production' && !connectionString) {
  throw new Error('TÜDAP üretim bağlantısı için POSTGRES_URL tanımlanmalıdır.')
}

export const pool = new Pool({ connectionString })
export const db = drizzle(pool, { schema })
