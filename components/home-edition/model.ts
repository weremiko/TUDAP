export type Item = { title: string; href: string; kind: string; keywords?: string }
export type Story = Item & {
  topic?: string
  slug: string
  excerpt: string
  author: string
  day: string
  cover: string
}

const covers: Record<string, string> = {
  "tudap-nasil-dogdu": "turna",
  "dil-edinimi-nedir": "edinim",
  "ask-bir-savas-midir-yolculuk-mu": "yol",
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
  } catch {
    /* Incomplete editor link */
  }
  return fallback
}

type Paper = { key: string; image: string; tone: string }
const papers: Record<string, Paper | undefined> = {
  edinim: { key: "edinim", image: "yaprak", tone: "#001eb0" },
  yol: { key: "ask", image: "gecit", tone: "#b6170b" },
  toplum: { key: "toplum", image: "sohbet", tone: "#003d2c" },
}
export function paperFor(slug: string) {
  return papers[coverFor(slug)]
}

// Only split a published title at its own punctuation. Edited titles fall back
// to the regular list if the composition no longer fits the cover.
export function coverStory(story: Story) {
  const paper = paperFor(story.slug)
  if (!paper) return
  const parts =
    story.title.trim().match(/^(.+?) (Nedir[?])(?: (.+))?$/iu) ||
    story.title.trim().match(/^(.+?) (mıdır, .+)$/u)
  if (!parts || parts[1].length > 13 || parts[2].length > 20 || (parts[3]?.length || 0) > 42) return
  return {
    ...paper,
    line: parts[1],
    italic: parts[2],
    teaser: parts[3] || "",
    topic: ["İçerikler", story.day].filter(Boolean).join("   /   "),
    author: story.author,
    href: story.href,
  }
}
