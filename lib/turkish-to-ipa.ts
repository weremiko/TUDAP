// TÜDAP-IPA • Tek giriş noktası. Her istek bağımsızdır. Sunucuda değişken profil durumu yoktur.
import { turkishToIPA as previous } from "./ipa/legacy.ts"
import { historical } from "./ipa/evidence.ts"
import { book, type Accent, type Reading } from "./ipa/book.ts"
import { wiki } from "./ipa/wiki.ts"
import { phrase } from "./ipa/speech.ts"
import { lower, plain, surface, vowel, type Step, type RecordStep } from "./ipa/morphology.ts"

export type TranscriptionProfile = "legacy" | "ergenç-uzun"
export type TranscriptionDetail = "narrow" | "broad" | "traditional"
export type TranscriptionRegister = "citation" | "connected" | "experimental"
export type TranscriptionNotation = "textbook" | "ipa" | "legacy"
export type TranscriptionVariants = "primary" | "alternatives"
export type TranscriptionAnalysis = "surface" | "morphological" | "phrase"
export type TranscriptionBoundary = "preserve" | "link"
export type TranscriptionEvidence = "none" | "summary"
export interface TranscribeOptions extends Omit<Reading, "accent"> {
  accents?: Record<number, Accent>
  history?: boolean
  marks?: boolean
  pauses?: boolean
  resyllabify?: boolean
  detail?: TranscriptionDetail
  register?: TranscriptionRegister
  notation?: TranscriptionNotation
  variants?: TranscriptionVariants
  analysis?: TranscriptionAnalysis
  boundaries?: TranscriptionBoundary
  evidence?: TranscriptionEvidence
  trace?: boolean
  gh?: "glide" | "offglide"
  rules?: Partial<{ allophones: boolean; assimilation: boolean; aspiration: boolean; stress: boolean }>
  overrides?: ReadonlyMap<string, string>
}
export interface TranscriptionOptions extends TranscribeOptions {
  broad: boolean
  profile?: TranscriptionProfile
}
export interface TranscriptionTrace {
  input: string
  normalized: string
  output: string
  detail: TranscriptionDetail
  register: TranscriptionRegister
  notation: TranscriptionNotation
  variants: TranscriptionVariants
  analysis: TranscriptionAnalysis
  boundaries: TranscriptionBoundary
  evidence: TranscriptionEvidence
  decisions: (Step & { word?: number })[]
  warnings: string[]
  alternatives: string[]
}

const tokens =
  /([A-Za-zçğıöşüâîûÇĞİÖŞÜÂÎÛ]+(?:['’ʼ][A-Za-zçğıöşüâîûÇĞİÖŞÜÂÎÛ]+)*(?:\+(?:\([ynsIA]\))?[A-Za-zçğıöşüâîûÇĞİÖŞÜÂÎÛ]+)*)/g
const blank = /^[ \t\u00a0]+$/
const skip: RecordStep = () => {}
function once(text: string, o: TranscribeOptions, log: RecordStep) {
  const mode = o.detail ?? "narrow"
  const narrow = mode === "narrow"
  const connected = mode === "narrow" && !!o.register && o.register !== "citation"
  const link = connected && o.boundaries !== "preserve" && o.rules?.assimilation !== false
  if (o.notation === "legacy" && mode !== "traditional") {
    return previous(text, {
      profile: "legacy",
      broad: !narrow,
      rules: { allophones: true, stress: true, assimilation: true, aspiration: true, ...o.rules },
    })
  }
  const textNfc = text.normalize("NFC")
  const input = o.history && mode !== "traditional" ? historical(textNfc, log) : textNfc
  const chunks = input
    .normalize("NFC")
    .replace(/i\u0307/g, "i")
    .split(tokens)
  const override = (s: string) => o.overrides?.get(lower(s))
  const original = chunks.slice()
  const info = new Map<number, ReturnType<typeof surface>>()
  if (narrow) {
    for (let i = 1; i < chunks.length; i += 2) {
      if (override(chunks[i])) continue
      const raw = chunks[i]
      if (raw.includes("+")) {
        log("input.word", String((i + 1) / 2), raw)
        const m = surface(raw, log, true, o.fallback)
        info.set(i, m)
        chunks[i] = m.word
      }
    }
  }
  if (link) {
    for (let i = 1; i + 2 < chunks.length; i += 2) {
      if (!blank.test(chunks[i + 1]) || override(original[i]) || override(original[i + 2])) continue
      log("input.word", String((i + 1) / 2), original[i])
      const pair = phrase(chunks[i], chunks[i + 2], log, !o.sourceOnly)
      if (pair) {
        info.delete(i)
        info.delete(i + 2)
        chunks[i] = pair[0]
        if (pair.length === 1) {
          chunks[i + 1] = ""
          chunks[i + 2] = ""
        } else chunks[i + 2] = pair[1]
        i += 2
      }
    }
  }
  const joined = new Set<number>()
  const transfers = new Map<number, string>()
  for (let i = 1; i < chunks.length; i += 2) {
    const raw = chunks[i]
    if (!raw) continue
    log("input.word", String((i + 1) / 2), original[i])
    const custom = override(original[i])
    if (custom) {
      const value = mode === "traditional" ? custom : custom.replace(/ɨ/g, "ï")
      log("user." + mode, raw, value)
      chunks[i] = value
      continue
    }
    if (mode === "traditional") {
      chunks[i] = wiki(surface(raw, log, false).word, log)
      continue
    }
    const nextIndex = chunks[i + 2] === "" && chunks[i + 1] === "" ? i + 4 : i + 2
    const next =
      link && blank.test(chunks[nextIndex - 1]) && chunks[nextIndex] && !override(original[nextIndex])
        ? plain(chunks[nextIndex])[0]
        : ""
    const onset = transfers.get(i)
    const linked = (segment: string) => {
      joined.add(nextIndex)
      if (o.resyllabify) transfers.set(nextIndex, segment)
      if (o.marks || o.resyllabify) chunks[nextIndex - 1] = "‿"
    }
    const result = book(
      raw,
      {
        prepared: info.get(i),
        onLink: linked,
        resyllabify: o.resyllabify,
        reading: o.reading,
        sourceOnly: o.sourceOnly,
        fallback: o.fallback,
        glottal: narrow && o.glottal && !joined.has(i),
        accent: o.accents?.[(i + 1) / 2],
        syllables: o.syllables,
        olderE: o.olderE,
        secondaryChoice: o.secondaryChoice,
        narrow: narrow && o.rules?.allophones !== false,
        connected,
        experimental: o.register === "experimental",
        // Vurgu tercihi ünlü niteliğini veya kitap gösterimini değiştirmez.
        stress: o.rules?.stress ?? !o.sourceOnly,
        aspiration: o.rules?.aspiration !== false,
        assimilation: o.rules?.assimilation !== false,
        ipa: o.notation === "ipa",
        gh: o.gh ?? (o.reading === "chapter" ? "offglide" : "glide"),
        next,
      },
      log,
    )
    chunks[i] = narrow
      ? "[" + (onset ? result.replace(/^([ˈˌ]?)/, "$1" + onset) : result) + "]"
      : "/" + result + "/"
  }
  for (let i = 0; i < chunks.length; i += 2) {
    const gap = chunks[i]
    if (gap.includes("+")) log("review.boundary", gap, "ek deseni çözülemedi")
    if (/[0-9]/.test(gap)) log("review.number", gap, "sayı açılımı yapılmadı")
    if (!gap || blank.test(gap) || gap === "‿") continue
    if (o.pauses && narrow) {
      chunks[i] = gap.replace(/[.?!…ǁ]+|[\r\n]+|[,;:|—]+/g, (s) => (/[.?!…ǁ\n\r]/.test(s) ? " ǁ" : " |"))
      if (gap !== chunks[i]) log("TUDAP.pause", gap, chunks[i])
    } else log("input.boundary", gap, "durak")
  }
  return chunks.join("")
}

export function transcribe(text: string, options?: TranscribeOptions & { trace?: false }): string
export function transcribe(text: string, options: TranscribeOptions & { trace: true }): TranscriptionTrace
export function transcribe(text: string, options: TranscribeOptions): string | TranscriptionTrace
export function transcribe(text: string, options: TranscribeOptions = {}): string | TranscriptionTrace {
  const detail = options.detail ?? "narrow"
  const register = detail === "narrow" ? (options.register ?? "citation") : "citation"
  const boundaries = register === "citation" ? "preserve" : (options.boundaries ?? "link")
  const variants = options.variants ?? "primary"
  const decisions: TranscriptionTrace["decisions"] = []
  let word: number | undefined
  const log: RecordStep = options.trace
    ? (rule, before, after) => {
        if (rule === "input.word") word = Number(before)
        if (rule === "input.word") return
        decisions.push({
          rule,
          before,
          after,
          word:
            rule === "input.boundary" || rule === "TUDAP.pause" || rule === "review.number"
              ? undefined
              : word,
        })
      }
    : skip
  const output = once(text, options, log)
  const alternatives: string[] = []
  if (variants === "alternatives" && detail === "narrow" && options.notation !== "legacy") {
    const other = register === "citation" ? "connected" : "citation"
    const v = once(
      text,
      { ...options, register: other, boundaries: other === "connected" ? "link" : "preserve" },
      skip,
    )
    const add = (v: string) => {
      if (v !== output && !alternatives.includes(v)) alternatives.push(v)
    }
    add(v)
    for (const reading of ["general", "chapter"] as const)
      add(once(text, { ...options, reading, gh: undefined }, skip))
    for (const secondaryChoice of [0, 1])
      add(once(text, { ...options, register: "experimental", secondaryChoice }, skip))
    if (/cankurtaran/i.test(text))
      add(once(text, { ...options, register: "citation", reading: "chapter" }, skip))
  }
  if (!options.trace) return [output, ...alternatives].join(" ~ ")
  return {
    input: text,
    normalized: lower(text),
    output,
    detail,
    register,
    boundaries,
    variants,
    decisions,
    warnings: decisions.filter((d) => d.rule.startsWith("review.")).map((d) => d.before + " → " + d.after),
    alternatives,
    notation: detail === "traditional" ? "ipa" : (options.notation ?? "textbook"),
    analysis:
      options.analysis ??
      (text.includes("+") ? "morphological" : boundaries === "link" ? "phrase" : "surface"),
    evidence: options.evidence ?? "none",
  }
}

// Eski çağrı biçimi desteklenir. Üçüncü mod için detail açıkça belirtilmelidir.
export function turkishToIPA(text: string, o: TranscriptionOptions = { broad: false }): string {
  return transcribe(text, {
    ...o,
    detail: o.detail ?? (o.broad ? "broad" : "narrow"),
    notation: o.profile === "legacy" ? "legacy" : o.notation,
    trace: false,
  })
}
