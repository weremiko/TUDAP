// TÜDAP-IPA • Tek giriş noktası. Her istek bağımsızdır. Sunucuda değişken profil durumu yoktur.
import { turkishToIPA as previous } from "./ipa/legacy.ts"
import { book } from "./ipa/book.ts"
import { wiki } from "./ipa/wiki.ts"
import { phrase } from "./ipa/speech.ts"
import { lower, plain, surface, type Step, type RecordStep } from "./ipa/morphology.ts"

export type TranscriptionProfile = "legacy" | "ergenç-uzun"
export type TranscriptionDetail = "narrow" | "broad" | "traditional"
export type TranscriptionRegister = "citation" | "connected" | "experimental"
export type TranscriptionNotation = "textbook" | "ipa" | "legacy"
export type TranscriptionVariants = "primary" | "alternatives"
export type TranscriptionAnalysis = "surface" | "morphological" | "phrase"
export type TranscriptionBoundary = "preserve" | "link"
export type TranscriptionEvidence = "none" | "summary"
export interface TranscribeOptions {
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
  decisions: Step[]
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
  const chunks = text
    .normalize("NFC")
    .replace(/i\u0307/g, "i")
    .split(tokens)
  const override = (s: string) => o.overrides?.get(lower(s))
  if (link) {
    for (let i = 1; i + 2 < chunks.length; i += 2) {
      if (!blank.test(chunks[i + 1]) || override(chunks[i]) || override(chunks[i + 2])) continue
      const pair = phrase(chunks[i], chunks[i + 2], log)
      if (pair) {
        chunks[i] = pair[0]
        if (pair.length === 1) {
          chunks[i + 1] = ""
          chunks[i + 2] = ""
        } else chunks[i + 2] = pair[1]
        i += 2
      }
    }
  }
  for (let i = 1; i < chunks.length; i += 2) {
    const raw = chunks[i]
    if (!raw) continue
    const custom = override(raw)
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
    const next =
      link && blank.test(chunks[i + 1]) && chunks[i + 2] && !override(chunks[i + 2])
        ? plain(chunks[i + 2])[0]
        : ""
    const result = book(
      raw,
      {
        narrow: narrow && o.rules?.allophones !== false,
        connected,
        experimental: o.register === "experimental",
        stress: o.rules?.stress !== false,
        aspiration: o.rules?.aspiration !== false,
        assimilation: o.rules?.assimilation !== false,
        ipa: o.notation === "ipa",
        gh: o.gh ?? "glide",
        next,
      },
      log,
    )
    chunks[i] = narrow ? "[" + result + "]" : "/" + result + "/"
  }
  return chunks.join("")
}

export function transcribe(text: string, options?: TranscribeOptions & { trace?: false }): string
export function transcribe(
  text: string,
  options: TranscribeOptions & { trace: true },
): TranscriptionTrace
export function transcribe(text: string, options: TranscribeOptions): string | TranscriptionTrace
export function transcribe(text: string, options: TranscribeOptions = {}): string | TranscriptionTrace {
  const detail = options.detail ?? "narrow"
  const register = detail === "narrow" ? (options.register ?? "citation") : "citation"
  const boundaries = register === "citation" ? "preserve" : (options.boundaries ?? "link")
  const variants = options.variants ?? "primary"
  const decisions: Step[] = []
  const log: RecordStep = options.trace
    ? (rule, before, after) => {
        decisions.push({ rule, before, after })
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
    if (v !== output) alternatives.push(v)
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
