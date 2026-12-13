export type Item = { title: string; href: string; kind: string; keywords?: string }
export type Story = Item & {
  slug: string
  excerpt: string
  author: string
  day: string
  cover: string
}

const covers: Record<string, string> = {
  "dil-edinimi-nedir": "edinim",
  "ask-bir-savas-midir-yolculuk-mu": "ask",
  "dilbilim-nasil-bilim-oldu": "bilim",
  "sosyodilbilim-nedir-dil-ve-toplum-arasindaki-iliski": "toplum",
  "hesaplamali-dilbilim-nedir-yapay-zek-ile-dilbilimin-kesisim-noktasi": "hesap",
}

export function coverFor(slug: string) {
  return Object.hasOwn(covers, slug) ? covers[slug] : ""
}

export function safeLink(raw: string | null, fallback: string) {
  if (!raw) return fallback
  const value = raw.trim()
  if (/^\/(?![/\\])/.test(value)) return value
  try {
    const url = new URL(value)
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.hostname === "dilbilim.org.tr" ? url.pathname + url.search + url.hash : value
    }
  } catch { /* Incomplete editor link */ }
  return fallback
}
