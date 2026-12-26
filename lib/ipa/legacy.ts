export type TranscriptionProfile = "legacy" | "ergenç-uzun"
export type TranscriptionDetail = "narrow" | "broad" | "traditional"
export type TranscriptionRegister = "citation" | "connected" | "experimental"
export type TranscriptionNotation = "textbook" | "legacy"
export type TranscriptionVariants = "primary" | "alternatives"
export type TranscriptionAnalysis = "surface" | "morphological" | "phrase"
export type TranscriptionBoundary = "preserve" | "link"
export type TranscriptionEvidence = "none" | "summary"

export interface TranscriptionOptions {
  broad: boolean
  profile?: TranscriptionProfile
  rules?: {
    allophones: boolean
    assimilation: boolean
    aspiration: boolean
    stress: boolean
  }
}

export interface TranscribeOptions {
  detail?: TranscriptionDetail
  register?: TranscriptionRegister
  notation?: TranscriptionNotation
  variants?: TranscriptionVariants
  analysis?: TranscriptionAnalysis
  boundaries?: TranscriptionBoundary
  evidence?: TranscriptionEvidence
  trace?: boolean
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
  decisions: Array<{ rule: string; before: string; after: string }>
}

const DEFAULT_RULES = {
  allophones: true,
  assimilation: true,
  aspiration: true,
  stress: true,
}

// ──────────────────────────────────────────────
// Yardımcı sınıflandırıcılar
// ──────────────────────────────────────────────

// Damaksıllaşmayı tetikleyen GERÇEK öndil ünlüleri (kaynak karakter düzeyinde).
// y, ∙I ve diğer IPA sembolleri bu kümede YER ALMAZ.
const REAL_FRONT_VOWELS = "eiöü"

function isVowel(c: string): boolean {
  return c?.length === 1 && "aeıioöuüâîûAEIİOÖUÜÂÎÛ".includes(c)
}

function isFrontVowel(c: string): boolean {
  // İnce ünlüler: e, i, ö, ü (ve uzun karşılıkları)
  // NOT: y, ∙I ve diğer IPA sembolleri burada ASLA yer almaz.
  return "eiöüîiİÖÜ".includes(c)
}

function isBackVowel(c: string): boolean {
  // Kalın ünlüler: a, ı, o, u (ve uzun karşılıkları)
  return "aıouâûAIOU".includes(c)
}

type AQuality = "front" | "back"
type AFeature = { quality: AQuality; duration?: "long" }
type ALexicalEvidence = {
  vowels: Record<number, AFeature>
  clearLateralLetterIndexes?: number[]
  consonantPlaces?: Record<number, "palatal" | "velar">
  page: string
  status: "attested"
}

const A_LEXICAL_EVIDENCE: Record<string, ALexicalEvidence> = {
  cila: { vowels: { 2: { quality: "front" } }, clearLateralLetterIndexes: [2], page: "85", status: "attested" },
  kağıt: { vowels: { 1: { quality: "front" } }, page: "85", status: "attested" },
  reklam: { vowels: { 2: { quality: "front" } }, clearLateralLetterIndexes: [4], page: "85, 233", status: "attested" },
  alaka: {
    vowels: {
      1: { quality: "back" },
      2: { quality: "front", duration: "long" },
      3: { quality: "back" },
    },
    clearLateralLetterIndexes: [2],
    page: "84",
    status: "attested",
  },
  lamba: { vowels: { 1: { quality: "front" } }, clearLateralLetterIndexes: [2], page: "233", status: "attested" },
  lav: { vowels: { 1: { quality: "front" } }, page: "233", status: "attested" },
  hakim: { vowels: { 1: { quality: "back", duration: "long" } }, page: "84", status: "attested" },
  pastane: { vowels: { 2: { quality: "back", duration: "long" } }, page: "84, 206, 272", status: "attested" },
  postane: { vowels: { 2: { quality: "back", duration: "long" } }, page: "84, 206, 272", status: "attested" },
}

function getSourceVowelOrdinal(chars: string[], i: number): number {
  let ordinal = 0
  for (let j = 0; j < i; j++) {
    if (isVowel(chars[j])) ordinal++
  }
  return ordinal + 1
}

function hasLexicalClearLateral(word: string, letterIndex: number): boolean {
  return A_LEXICAL_EVIDENCE[word]?.clearLateralLetterIndexes?.includes(letterIndex) ?? false
}

function getLexicalConsonantPlace(word: string, letterIndex: number): "palatal" | "velar" | undefined {
  return A_LEXICAL_EVIDENCE[word]?.consonantPlaces?.[letterIndex]
}

function isFrontALegacy(chars: string[], i: number): boolean {
  const word = chars.join("")
  const prev = i > 0 ? chars[i - 1] : ""
  const next = i < chars.length - 1 ? chars[i + 1] : ""
  const prevClearL = prev === "l" && isLexicalThinL(word, i - 1)
  const nextClearL = next === "l" && ["kalp", "kemal", "hâl", "hâlâ"].some((stem) => word.startsWith(stem))
  const nearClearL = prevClearL || nextClearL
  const nearPalatalKOrGOrY = prev === "k" || prev === "g" || prev === "y" ||
                             next === "k" || next === "g"
  return nearClearL || (chars[i] === "â" && nearPalatalKOrGOrY)
}

function isFrontA(
  chars: string[],
  i: number,
  sourceWord?: string,
  profile: TranscriptionProfile = "ergenç-uzun",
): boolean {
  if (profile === "legacy") return isFrontALegacy(chars, i)

  const cleanSource = (sourceWord ?? chars.join("")).replace(/[ːˑ:.]/g, "")
  const ordinal = getSourceVowelOrdinal(chars, i)
  const lexical = A_LEXICAL_EVIDENCE[cleanSource]?.vowels[ordinal]
  if (lexical) return lexical.quality === "front"

  const sourceVowels = cleanSource.split("").filter(isVowel)
  if (ordinal === 1 && sourceVowels.length === 2 && sourceVowels[0] === "a" && sourceVowels[1] === "i") {
    return true
  }

  const prev = i > 0 ? chars[i - 1] : ""
  const next = i < chars.length - 1 ? chars[i + 1] : ""
  const prevClearL = prev === "l" &&
    (hasLexicalClearLateral(cleanSource, i) || isLexicalThinL(cleanSource, i - 1))
  const nextClearL = next === "l" &&
    (hasLexicalClearLateral(cleanSource, i + 2) || isLexicalThinL(cleanSource, i + 1))
  const nearClearL = prevClearL || nextClearL
  const nearPalatalKOrGOrY = prev === "k" || prev === "g" || prev === "y" ||
                             next === "k" || next === "g"
  return nearClearL || (chars[i] === "â" && nearPalatalKOrGOrY)
}

function isVoicedFinalException(word: string, c: string): boolean {
  const exceptions: Record<string, string[]> = {
    d: ["ad", "yad", "öd", "od", "had", "red", "sed", "med", "ced", "kod", "mod", "metod", "etüd", "lord"],
    c: ["sac", "hac", "tac"],
    b: ["rab", "tıb"],
    g: ["lig", "jeolog", "blog"],
  }
  return exceptions[c]?.includes(word) ?? false
}

function isPalatalizationException(word: string): boolean {
  return word.startsWith("kip")
}

function isLexicalThinL(word: string, i: number): boolean {
  const darkInitial = ["lodos", "loş", "lapa"]
  if (i === 0) return !darkInitial.some((stem) => word.startsWith(stem))
  const thinStems = [
    "kalp", "hayal", "hâl", "rol", "gol", "alkol", "normal", "selam", "hilal", "kemal",
  ]
  return thinStems.some((stem) => word.startsWith(stem))
}

// s. 88–89. Çok heceli sözcükte ilk ünlü kapalı, sonraki e'ler açık
// eğilimini varsayım olarak kullan. Özel kayıcı J için s. 253 esas alınır.
function openE(chars: string[], i: number): boolean {
  const next = chars[i + 1]
  if (next === "J") return false
  if (next === "y" && !isVowel(chars[i + 2])) return true
  if (next === "ː" || next === "ˑ") return false
  if (["kendi", "belki"].includes(chars.join("")) && i === 1) return true
  return chars.slice(0, i).some(isVowel) || !chars.slice(i + 1).some(isVowel)
}

function isRoundVowel(c: string): boolean {
  // Yuvarlak ünlüler: o, ö, u, ü
  return c?.length === 1 && "oöuüOÖUÜ".includes(c)
}

function isUnvoicedStop(c: string): boolean {
  return "ptk".includes(c)
}

function normalizeTurkishInput(text: string): { word: string; specialName: boolean } {
  const normalized = text
    .normalize("NFC")
    .replace(/ϊ/g, "i")
    .replace(/i\u0307/g, "i")
  const specialName = /^[A-ZÇĞİÖŞÜÂÎÛ]/.test(normalized)
  const word = normalized
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .replace(/Ç/g, "ç")
    .replace(/Ğ/g, "ğ")
    .replace(/Ş/g, "ş")
    .replace(/Ö/g, "ö")
    .replace(/Ü/g, "ü")
    .replace(/Â/g, "â")
    .replace(/Î/g, "î")
    .replace(/Û/g, "û")
    .toLowerCase()
  return { word, specialName }
}

// Önceki hece başlangıcı araması
function isWordOrSyllableStart(chars: string[], i: number): boolean {
  if (i === 0) return true
  // Önceki karakter ünlü veya boşluk ise hece başı
  return isVowel(chars[i - 1]) || chars[i - 1] === " "
}

// ──────────────────────────────────────────────
// Ünlü düşmesi (apokope / senkop) ön işleme
// Dar ünlülü ikinci heceli kökler + ünlüyle başlayan ek
// Örn. burun + u → burnu, ağız + a → ağza
// ──────────────────────────────────────────────
const VOWEL_DROP_STEMS: Record<string, string> = {
  gönül: "gönl",
  akıl: "akl",
  ağız: "ağz",
  alın: "aln",
  burun: "burn",
  karın: "karn",
  boyun: "boyn",
  oğul: "oğl",
  omuz: "omz",
  fikir: "fikr",
  isim: "ism",
  şehir: "şehr",
  şekil: "şekl",
  ömür: "ömr",
  hüküm: "hükm",
  sabır: "sabr",
  zihin: "zihn",
  nesil: "nesl",
  asıl: "asl",
  vakit: "vakt",
  göğüs: "göğs",
}

function applyVowelDrop(word: string, specialName: boolean, preserveBoundary = false): string {
  if (specialName) return preserveBoundary ? word : word.replace(/\+/g, "")

  const explicit = word.match(/^([a-zçğıöşü]+)\+([aeıioöuü].*)$/)
  if (explicit) {
    const dropped = VOWEL_DROP_STEMS[explicit[1]]
    return dropped ? dropped + explicit[2] : preserveBoundary ? word : word.replace("+", "")
  }

  for (const [stem, dropped] of Object.entries(VOWEL_DROP_STEMS)) {
    if (word.startsWith(stem) && isVowel(word[stem.length]) && word !== "gönüle") {
      return dropped + word.slice(stem.length)
    }
  }
  return preserveBoundary ? word : word.replace(/\+/g, "")
}

// ──────────────────────────────────────────────
// Metatez (ses aktarımı) ön işleme
// kibrit→kirbit, yanlış→yalnış vb.
// ──────────────────────────────────────────────
function applyMetathesis(word: string): string {
  const map: Record<string, string> = {
    kibrit: "kirbit",
    yanlış: "yalnış",
  }
  return map[word.toLowerCase()] ?? word
}

// ──────────────────────────────────────────────
// /h/ düşmesi (hane bileşikleri)
// Örn. kahvehane → kahveane, dershane → dersane
// ──────────────────────────────────────────────
function applyHDrop(word: string): string {
  // -hane → -ane (ve önceki ünlü uzar – uzama ː ile ayrıca işlenir)
  return word.replace(/hane/g, "ːane")
}

const NARROW_HANE_COMPOUNDS = new Set(["pastahane", "postahane", "pastane", "postane"])

function applyNarrowHDrop(word: string): string {
  if (!NARROW_HANE_COMPOUNDS.has(word)) return word
  return word.replace(/hane$/, "ne")
}

function applyGhRules(word: string, profile: TranscriptionProfile = "legacy"): string {
  // Uppercase J marks the glide after input has been lowercased.
  let result = word.replace(/eğ/g, "eJ")
  result = result.replace(/([aeıioöuü])ğ\1/g, "$1ː")

  if (profile === "ergenç-uzun") {
    result = result.replace(/([aeıioöuü])ğ(?=[^aeıioöuü]|$)/g, (match, vowel: string, offset: number) => {
      const right = result[offset + match.length]
      if (right === undefined || word === "ağrı") return `${vowel}ː`
      return `${vowel}ˑ`
    })
  } else {
    result = result.replace(/([aeıioöuü])ğ(?=[^aeıioöuü]|$)/g, "$1ː")
  }

  return result.replace(/([aeıioöuü])ğ([aeıioöuü])/g, "$1$2")
}

const CONTRACTION_MAP: Record<string, string> = {
  geleceğim: "geliciːm",
  yapacağım: "yapacːam",
  alacağım: "alacːam",
}

function applyContractions(word: string): string {
  return CONTRACTION_MAP[word] ?? word
}

function applyLexicalAFeatures(word: string): string {
  const evidence = A_LEXICAL_EVIDENCE[word]
  if (!evidence) return word

  const chars = word.split("")
  let vowelOrdinal = 0
  for (let i = 0; i < chars.length; i++) {
    if (!isVowel(chars[i])) continue
    vowelOrdinal++
    if (evidence.vowels[vowelOrdinal]?.duration !== "long") continue
    if (chars[i + 1] === "ː" || chars[i + 1] === "ˑ") continue
    chars.splice(i + 1, 0, "ː")
    i++
  }
  return chars.join("")
}

const LEXICAL_LENGTH_MAP: Record<string, string> = {
  lale: "laːle",
  selam: "selaːm",
  marul: "maːrul",
  divan: "diːvan",
  halit: "haːlit",
  kimyasal: "kimyaˑsal",
  siyasal: "siyaˑsal",
  maalesef: "maːlesef",
}

function applyLexicalLength(word: string): string {
  return LEXICAL_LENGTH_MAP[word] ?? word
}

const NARROW_LEXICAL_LENGTH_MAP: Record<string, string> = {
  lider: "liˑder",
  memur: "meˑmur",
  temin: "teˑmin",
}

function applyNarrowLexicalLength(word: string): string {
  return NARROW_LEXICAL_LENGTH_MAP[word] ?? word
}

// ──────────────────────────────────────────────
// Çıkış yeri benzeşmesi: n + b/p → m
// Örn. on bir → [ɔmbɪɾ]
// ──────────────────────────────────────────────
function applyNAssimilation(word: string): string {
  return word.replace(/n([bp])/g, "m$1")
}

// ──────────────────────────────────────────────
// Çıkış biçimi benzeşmesi: nl → nn
// Örn. yanlış → yannış (metatezden sonra yalnış ama bu kural nl için)
// ──────────────────────────────────────────────
function applyNLAssimilation(word: string): string {
  const exceptions = ["şenlik", "günlük", "canlı", "insanlık"]
  if (exceptions.some((exception) => word === exception || word.startsWith(exception))) return word
  return word.replace(/nl/g, "nn")
}

// ──────────────────────────────────────────────
// Ana transkripsiyon (tek kelime, IPA dizisi döndürür)
// ──────────────────────────────────────────────
function transcribeWord(rawWord: string, options: TranscriptionOptions): string {
  const rules = { ...DEFAULT_RULES, ...options.rules }
  const profile = options.profile ?? "ergenç-uzun"
  // 1. Ön işleme zinciri
  const normalized = normalizeTurkishInput(rawWord)
  const sourceWord = normalized.word
  let word = normalized.word
  if (rules.assimilation) {
    word = applyContractions(word)
    if (profile === "ergenç-uzun") {
      word = applyNarrowHDrop(word)
      word = applyLexicalAFeatures(word)
    }
    word = applyLexicalLength(word)
    if (profile === "ergenç-uzun") word = applyNarrowLexicalLength(word)
    word = applyMetathesis(word)
    word = applyVowelDrop(word, normalized.specialName)
    word = applyGhRules(word, profile)
    if (profile === "legacy") word = applyHDrop(word)
    word = applyNAssimilation(word)
    word = applyNLAssimilation(word)
  }

  const chars = word.split("")
  let result = ""

  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    const prev = i > 0 ? chars[i - 1] : ""
    const next = i < chars.length - 1 ? chars[i + 1] : ""
    const isFirst = i === 0
    const isLast = i === chars.length - 1

    // ── Boşluk / noktalama ──
    if (c.match(/[\s.,!?;:\-()'"]/)) { result += c; continue }

    // ── Önceden işlenmiş uzatma belirteci ──
    if (c === "ː" || c === "ˑ") { result += c; continue }

    // ══════════════════════════════════════
    // ÜNLÜLER
    // ══════════════════════════════════════
    if (isVowel(c)) {
      // ── Düzeltme işaretli (uzun) ünlüler ──
      if (c === "â") {
        result += isFrontA(chars, i, sourceWord, profile) ? "aː" : "ɑː"
        continue
      }
      if (c === "î") { result += "iː"; continue }
      if (c === "û") { result += "uː"; continue }

      // ── /a/ ──
      // Artdamaksıl [ɑ] varsayılandır; açık l veya düzeltme işaretli palatal bağlamda [a].
      if (c === "a") {
        if (!rules.allophones) { result += "a"; continue }
        // The length marker is emitted separately on the next iteration.
        result += isFrontA(chars, i, sourceWord, profile) ? "a" : "ɑ"
        continue
      }

      // ── /e/ ──
      // Açıklık derecesi için openE kullanılır.
      if (c === "e") {
        if (!rules.allophones) { result += "e"; continue }
        result += openE(chars, i) ? "ɛ" : "e"
        continue
      }

      // ── /ı/ ──
      // Narrow textbook layer uses [ɨ]; the legacy glyph remains available to the legacy profile.
      if (c === "ı") {
        result += rules.allophones ? profile === "ergenç-uzun" ? "ɨ" : "ϊ" : "ɯ"
        continue
      }

      // ── /i/ ──
      // Kısa → açık [ɪ], uzun (ğ sonrası) → kapalı [i]
      if (c === "i") {
        if (!rules.allophones) { result += "i"; continue }
        const isLong = prev === "ğ" || next === "ː" || next === "ˑ"
        result += isLong ? "i" : "ɪ"
        continue
      }

      // ── /o/ ──
      // Türkçe kökenli kısa → açık [ɔ], alıntı/uzun → kapalı [o]
      if (c === "o") {
        if (!rules.allophones) { result += "o"; continue }
        const isLong = prev === "ğ" || next === "ː" || next === "ˑ"
        result += isLong ? "o" : "ɔ"
        continue
      }

      // ── /ö/ ──
      // Açık [œ] (genel), kapalı [ø] (uzun/ğ sonrası); sözcük sonunda kullanılmaz (Türkçe kısıtı)
      if (c === "ö") {
        if (!rules.allophones) { result += "ö"; continue }
        const isLong = prev === "ğ" || next === "ː" || next === "ˑ"
        result += isLong ? "ø" : "œ"
        continue
      }

      // ── /u/ ──
      // Kısa [U], uzun [u]. Uzunluk işareti ayrıca yazılır.
      if (c === "u") {
        if (!rules.allophones) { result += "u"; continue }
        const isLong = prev === "ğ" || next === "ː" || next === "ˑ"
        result += isLong ? "u" : profile === "ergenç-uzun" ? "ʊ" : "U"
        continue
      }

      // ── /ü/ ──
      // Açık [Y], kapalı [y] (uzun/ğ sonrası)
      if (c === "ü") {
        if (!rules.allophones) { result += "y"; continue }
        const isLong = prev === "ğ" || next === "ː" || next === "ˑ"
        result += isLong ? "y" : profile === "ergenç-uzun" ? "ʏ" : "Y"
        continue
      }

      result += c
      continue
    }

    // ── /ğ/ ──
    // Ses değeri yok: sadece önceki ünlüyü uzatır [ː]
    // Kalın ünlü sonrası → sade uzatma
    // İnce ünlü sonrası → diphthong kısaltması (diphthong oluşur)
    if (c === "ğ") {
      result += ["â", "î", "û"].includes(prev) ? "" : "ː"
      continue
    }

    // ══════════════════════════════════════
    // ÜNSÜZLER
    // ══════════════════════════════════════

    // ── /p/ – aspirasyon ──
    // Kelime/hece başı + arkasından ünlü geliyorsa üflemeli [pʰ]; sözcük sonunda yok
    if (c === "p") {
      const aspirate = rules.aspiration && isWordOrSyllableStart(chars, i) && isVowel(next) && !isLast
      result += aspirate ? "pʰ" : "p"
      continue
    }

    // ── /t/ – aspirasyon ──
    if (c === "t") {
      const palatalFinal = word === "saat" && isLast
      const aspirate = !palatalFinal && rules.aspiration &&
                       isWordOrSyllableStart(chars, i) && isVowel(next) && !isLast
      result += palatalFinal ? "tʲ" : aspirate ? "tʰ" : "t"
      continue
    }

    // ── /k/ – aspirasyon + damaksıllaşma ──
    // Gerçek öndil ünlüsü veya ön-damaksıl [a] bağlamında damaksıllaşır.
    // Sözcük sonunda aspirasyon yok.
    if (c === "k") {
      const palatalizationException = isPalatalizationException(word)
      const lexicalPlace = getLexicalConsonantPlace(sourceWord, i + 1)
      const sourceChars = sourceWord.split("")
      const nextAfterA = sourceChars[i + 2]
      const front = rules.allophones && !palatalizationException &&
                    (lexicalPlace ? lexicalPlace === "palatal" :
                    ((prev.length > 0 && REAL_FRONT_VOWELS.includes(prev)) ||
                    (next.length > 0 && REAL_FRONT_VOWELS.includes(next) && next !== "a" && next !== "â") ||
                    ((next === "a" || next === "â") && nextAfterA === "ğ")))
      const base = front ? "c" : "k"
      const aspirate = rules.aspiration && isWordOrSyllableStart(chars, i) && isVowel(next) && !isLast
      result += aspirate ? base + "ʰ" : base
      continue
    }

    // ── /b/ – son ses ötümsüzleşmesi ──
    if (c === "b") {
      const preserveVoiced = isVoicedFinalException(word, c)
      result += rules.allophones && isLast && !preserveVoiced ? "p" : "b"
      continue
    }

    // ── /d/ – son ses ötümsüzleşmesi ──
    if (c === "d") {
      const preserveVoiced = isVoicedFinalException(word, c)
      result += rules.allophones && isLast && !preserveVoiced ? "t" : "d"
      continue
    }

    // ── /c/ (Türkçe <c> = /dʒ/) – son ses ötümsüzleşmesi ──
    if (c === "c") {
      const preserveVoiced = isVoicedFinalException(word, c)
      result += rules.allophones && isLast && !preserveVoiced ? "tʃ" : "dʒ"
      continue
    }

    // ── /g/ – son ses ötümsüzleşmesi + damaksıllaşma ──
    // Gerçek öndil ünlüsü veya ön-damaksıl [a] bağlamında damaksıllaşır.
    if (c === "g") {
      if (!rules.allophones) { result += "ɡ"; continue }
      const preserveVoiced = isVoicedFinalException(word, c)
      const front = (prev.length > 0 && REAL_FRONT_VOWELS.includes(prev)) ||
                    (next.length > 0 && REAL_FRONT_VOWELS.includes(next)) ||
                    (next === "a" && isFrontA(chars, i + 1, sourceWord, profile)) ||
                    (next === "â" && isFrontA(chars, i + 1, sourceWord, profile))
      if (isLast && preserveVoiced) {
        result += "ɡ"
      } else if (isLast) {
        result += front ? "c" : "k"
      } else {
        result += front ? "ɟ" : "ɡ"
      }
      continue
    }

    // ── /z/ – son seste yarı ötümsüzleşme ──
    if (c === "z") {
      result += rules.allophones && isLast ? "z̥" : "z"
      continue
    }

    // ── /n/ – çıkış yeri benzeşmesi ──
    // SADECE hemen sonraki harf k/g ise [ŋ], hemen sonraki f/v ise [ɱ].
    // Sözcük sonu veya başka harf → kesinlikle [n].
    if (c === "n") {
      if (!isLast && "kg".includes(next)) {
        result += "ŋ"       // artdamak öncesi
      } else if (!isLast && "fv".includes(next)) {
        result += "ɱ"       // diş-dudak öncesi
      } else if (!isLast && "pb".includes(next)) {
        result += "m"       // çift dudak (ön işlemede zaten m olur, güvenlik)
      } else {
        result += "n"       // sözcük sonu dahil diğer tüm durumlar
      }
      continue
    }

    // ── /l/ – ince/kalın değişke ──
    if (c === "l") {
      if (!rules.allophones) { result += "l"; continue }
      const lexicalThin = isLexicalThinL(sourceWord, i) || hasLexicalClearLateral(sourceWord, i + 1)
      const prevIsFrontA = prev === "a" || prev === "â" ? isFrontA(chars, i - 1, sourceWord, profile) : false
      const nextIsFrontA = next === "a" || next === "â" ? isFrontA(chars, i + 1, sourceWord, profile) : false
      const longFrontNeighbor = ["â", "î", "û"].includes(prev) || ["â", "î", "û"].includes(next)
      const rightVowelDominates = isVowel(next)
      const vowelContext = rightVowelDominates ? isFrontVowel(next) : isFrontVowel(prev)
      const thinContext = lexicalThin || longFrontNeighbor || vowelContext || prevIsFrontA || nextIsFrontA
      result += thinContext ? "l" : "ɫ"
      continue
    }

    // ── /r/ – konum değişkeleri ──
    if (c === "r") {
      if (!rules.allophones) { result += "ɾ"; continue }
      if (isFirst) {
        result += "r"         // sözcük başı: çok vuruşlu [r]
      } else if (isLast) {
        result += "ɣ"         // sözcük sonu: sürtünücü [ɣ]
      } else {
        result += "ɼ"         // içses: tek vuruşlu [ɼ]
      }
      continue
    }

    // s. 168. /f/ için çevresel değişke tanımlanmıyor.
    if (c === "f") { result += "f"; continue }

    // ── /v/ – dudaksıllaşma + ünlü arasında yarı ünlü ──
    // Düz ünlüler (a, e, ı, i) yanında standart [v]
    // Yuvarlak ünlüler (o, ö, u, ü) yanında dudaksıllaşma [β] veya [v˚]
    // Yuvarlak-düz ünlü arasında (içses) → [ʋ]
    if (c === "v") {
      if (!rules.allophones) { result += "v"; continue }
      const prevRound = isRoundVowel(prev)
      const nextRound = isRoundVowel(next)
      const prevVowel = isVowel(prev)
      const nextVowel = isVowel(next)
      
      // Yuvarlak-düz ünlü arasında [ʋ]
      if (prevRound && nextVowel && !nextRound) {
        result += "ʋ"
      } else if (nextRound && prevVowel && !prevRound) {
        result += "ʋ"
      }
      // Yuvarlak ünlü yanında dudaksıllaşma
      else if (prevRound || nextRound) {
        result += "β"
      }
      // Düz ünlüler yanında standart [v]
      else {
        result += "v"
      }
      continue
    }

    // ── /y/ – yarı ünlü değişkeleri (ÇOK ÖNEMLİ) ──
    if (c === "y") {
      // hediye, belediye, geriye, niye: i+y+e ortamında kayma sesi [j]
      if (prev === "i" && next === "e") {
        result += "j"
        continue
      }
      // /i/ sonrası → önceki [i]'yi uzatır, [y] kendisi ses vermez, [:] olur
      if (prev === "i") {
        result += ":"
        continue
      }
      // Yuvarlak öndil ünlüsü (ö, ü) sonrası → [∙I]
      if (prev === "ö" || prev === "ü") {
        result += "∙I"
        continue
      }
      // Sözcük/hece başında (önses) → [j]
      if (isFirst || !isVowel(prev)) {
        result += "j"
        continue
      }
      // Hece sonu / sonses: arkasından ünsüz geliyorsa veya kelime bitiyorsa → [∙I]
      if (!isVowel(next) || isLast) {
        result += "∙I"
        continue
      }
      // İki ünlü arasında kalan durumlar → [j]
      result += "j"
      continue
    }

    // ── /h/ – konuma bağlı değişke ──
    if (c === "h") {
      if (!rules.allophones) { result += "h"; continue }
      // Ergenç & Uzun (2020), s. 206. Önce sağdaki bitişik ünlüyü dene.
      const vowel = isVowel(next) ? next : isVowel(prev) ? prev : ""
      result += !vowel ? "h" : isFrontVowel(vowel) ? "ç" : "x"
      continue
    }

    // ── /ç/ – ötümsüz postalveolar afrikat ──
    // Geniş transkripsiyonda /tʃ/, dar transkripsiyonda aynı; tabloda /ç/ simgesiyle gösterilir
    if (c === "ç") {
      result += options.broad ? "tʃ" : "tʃ"
      continue
    }

    // ── Kalan sabit ünsüzler ──
    const consonantMap: Record<string, string> = {
      J: "j",
      j: "ʒ",
      m: "m",
      s: "s",
      ş: "ʃ",
    }
    result += consonantMap[c] ?? c
  }

  return result
}

// ──────────────────────────────────────────────
// Vurgu ekleme (dar transkripsiyon)
// ──────────────────────────────────────────────
const INITIAL_STRESS_WORDS = new Set([
  "şimdi", "sonra", "önce", "bazen", "zaten", "henüz", "ancak", "yalnız", "hemen", "yine",
  "ayrıca", "gerçi", "sanki", "keşke", "hani", "işte", "öyle", "böyle", "şöyle", "nasıl",
  "niçin", "nerede", "hangi", "bütün", "acaba", "lütfen", "hayır", "teyze", "anne", "masa",
  "gazete", "pencere", "lokanta", "fabrika", "sinema", "tiyatro", "banka", "radyo", "lale",
])

const CIRCUMFLEX_INITIAL_STRESS = new Set(["âdet", "âlem", "hâlâ"])
const LEXICAL_PENULT_STRESS = new Set(["maalesef"])

const PLACE_INITIAL_STRESS = new Set([
  "tokat", "bodrum", "aydın", "konya", "bursa", "sivas", "izmir", "muğla",
])
const PLACE_PENULT_STRESS = new Set(["istanbul", "antalya", "edirne"])
const PLACE_ANTEPENULT_STRESS = new Set([
  "ankara", "adana", "erzurum", "malatya", "amasya", "kanada",
])

const SUFFIX_PATTERNS = [
  ["sınız", "sInIz"], ["siniz", "sInIz"], ["sunuz", "sInIz"], ["sünüz", "sInIz"],
  ["mış", "mIş"], ["miş", "mIş"], ["muş", "mIş"], ["müş", "mIş"],
  ["yor", "yor"], ["dır", "dIr"], ["dir", "dIr"], ["dur", "dIr"], ["dür", "dIr"],
  ["sın", "sIn"], ["sin", "sIn"], ["sun", "sIn"], ["sün", "sIn"],
  ["mı", "mI"], ["mi", "mI"], ["mu", "mI"], ["mü", "mI"],
  ["ca", "CA"], ["ce", "CA"], ["ça", "CA"], ["çe", "CA"],
  ["la", "lA"], ["le", "lA"], ["dı", "dI"], ["di", "dI"], ["du", "dI"], ["dü", "dI"],
  ["sa", "sA"], ["se", "sA"], ["ken", "ken"],
  ["ım", "Im"], ["im", "Im"], ["um", "Im"], ["üm", "Im"],
  ["ız", "Iz"], ["iz", "Iz"], ["uz", "Iz"], ["üz", "Iz"],
] as const

type SuffixMatch = { pos: number; type: string }

function findUnstressedSuffixes(source: string): SuffixMatch[] {
  const matches: SuffixMatch[] = []
  if (!source.includes("+")) {
    const yor = source.indexOf("yor", 2)
    if (yor >= 0) matches.push({ pos: yor, type: "yor" })
    return matches
  }

  let cursor = 0
  while (cursor < source.length) {
    const plus = source.indexOf("+", cursor)
    if (plus < 0) break
    const partStart = plus + 1
    const nextPlus = source.indexOf("+", partStart)
    const part = source.slice(partStart, nextPlus < 0 ? source.length : nextPlus)

    if (part === "mak" || part === "mek") {
      cursor = partStart
      continue
    }
    if (part === "ma" || part === "me" || part.startsWith("ma") || part.startsWith("me")) {
      matches.push({ pos: partStart, type: "mA" })
    } else {
      for (const [suffix, type] of SUFFIX_PATTERNS) {
        const index = part.indexOf(suffix)
        if (index >= 0) {
          matches.push({ pos: partStart + index, type })
          break
        }
      }
    }
    cursor = partStart
  }
  return matches
}

function countSourceVowels(word: string): number {
  return word.replace(/\+/g, "").split("").filter(isVowel).length
}

function getStressTarget(source: string, specialName: boolean): number {
  const vowelCount = countSourceVowels(source)
  const clean = source.replace(/\+/g, "").replace(/[ːˑ:.]/g, "")

  if (specialName && PLACE_INITIAL_STRESS.has(clean)) return 0
  if (specialName && PLACE_PENULT_STRESS.has(clean)) return Math.max(0, vowelCount - 2)
  if (specialName && PLACE_ANTEPENULT_STRESS.has(clean)) return Math.max(0, vowelCount - 3)
  if (CIRCUMFLEX_INITIAL_STRESS.has(clean)) return 0

  const suffixes = findUnstressedSuffixes(source)
  if (suffixes.length > 0) {
    let selected = suffixes[0]
    if (selected.type === "dI" && suffixes[1]?.type === "mI") selected = suffixes[1]
    const vowelsBefore = source.slice(0, selected.pos).split("").filter(isVowel).length
    return Math.max(0, vowelsBefore - 1)
  }

  if (INITIAL_STRESS_WORDS.has(clean)) return 0
  if (LEXICAL_PENULT_STRESS.has(clean)) return Math.max(0, vowelCount - 2)
  return Math.max(0, vowelCount - 1)
}

function getSourceOnset(source: string, target: number): string {
  const clean = source.replace(/\+/g, "").replace(/[ːˑ:.]/g, "")
  const vowelPositions: number[] = []
  for (let i = 0; i < clean.length; i++) {
    if (isVowel(clean[i])) vowelPositions.push(i)
  }
  if (target >= vowelPositions.length) return ""
  const targetPos = vowelPositions[target]
  const previousPos = target > 0 ? vowelPositions[target - 1] : -1
  return clean.slice(previousPos + 1, targetPos).slice(-1)
}

const IPA_VOWEL_CHARS = "aɑeɛæɯɨϊɪiɔøœʊUuʏYyoIα"
const IPA_LENGTH_MARKS = "ːˑ:."

function getIPAVowelGroups(transcribed: string): number[] {
  const starts: number[] = []
  let inVowel = false
  for (let i = 0; i < transcribed.length; i++) {
    const c = transcribed[i]
    if (c === "∙" && transcribed[i + 1] === "I") {
      i++
      continue
    }
    if (IPA_VOWEL_CHARS.includes(c)) {
      if (!inVowel) starts.push(i)
      inVowel = true
    } else if (inVowel && IPA_LENGTH_MARKS.includes(c)) {
      continue
    } else {
      inVowel = false
    }
  }
  return starts
}

const IPA_ONSET_MAP: Record<string, string[]> = {
  p: ["p", "pʰ"], t: ["t", "tʰ"], k: ["k", "c"], g: ["ɡ", "ɟ", "k", "c"],
  b: ["b", "p"], d: ["d", "t"], c: ["dʒ", "tʃ"], ç: ["tʃ"],
  f: ["f", "ɸ"], v: ["v", "β", "ʋ"], s: ["s"], z: ["z", "z̥"],
  ş: ["ʃ"], j: ["ʒ"], m: ["m"], n: ["n", "ŋ", "ɱ", "m"],
  l: ["l", "ɫ"], r: ["ɾ", "ɼ", "ɣ"], y: ["j", "∙I", ":"],
  h: ["h", "ç", "x", "ɦ"],
}

function findIPAOnset(transcribed: string, targetGroupStart: number, sourceOnset: string): number | undefined {
  let position = -1
  for (const ipa of IPA_ONSET_MAP[sourceOnset] ?? []) {
    position = Math.max(position, transcribed.lastIndexOf(ipa, targetGroupStart - 1))
  }
  return position >= 0 ? position : undefined
}

function addStress(transcribed: string, source: string, specialName: boolean): string {
  if (countSourceVowels(source) <= 1) return transcribed
  const target = getStressTarget(source, specialName)
  const vowelGroups = getIPAVowelGroups(transcribed)
  if (target >= vowelGroups.length) return transcribed
  const targetGroupStart = vowelGroups[target]
  const sourceOnset = getSourceOnset(source, target)
  const onsetPosition = sourceOnset ? findIPAOnset(transcribed, targetGroupStart, sourceOnset) : undefined
  const position = onsetPosition ?? targetGroupStart
  return transcribed.slice(0, position) + "ˈ" + transcribed.slice(position)
}

function prepareStressWord(
  word: string,
  rules: typeof DEFAULT_RULES,
  specialName: boolean,
  profile: TranscriptionProfile,
): string {
  let result = word
  if (rules.assimilation) {
    result = applyContractions(result)
    if (profile === "ergenç-uzun") {
      result = applyNarrowHDrop(result)
      result = applyLexicalAFeatures(result)
    }
    result = applyLexicalLength(result)
    if (profile === "ergenç-uzun") result = applyNarrowLexicalLength(result)
    result = applyMetathesis(result)
    result = applyVowelDrop(result, specialName, true)
    result = applyGhRules(result, profile)
    if (profile === "legacy") result = applyHDrop(result)
    result = applyNAssimilation(result)
    result = applyNLAssimilation(result)
  }
  return result
}

// ──────────────────────────────────────────────
// Dışa aktarılan ana fonksiyon
// ──────────────────────────────────────────────
export function turkishToIPA(text: string, options: TranscriptionOptions): string {
  if (!text) return ""
  const rules = { ...DEFAULT_RULES, ...options.rules }

  const tokens = text.split(/(\s+|[.,!?;:—\-()'"«»""])/g)

  return tokens
    .map((token) => {
      if (!token) return ""
      if (token.match(/^[\s.,!?;:—\-()'"«»""]+$/)) return token
      const normalized = normalizeTurkishInput(token)
      const transcribed = transcribeWord(token, options)
      const stressWord = prepareStressWord(
        normalized.word,
        rules,
        normalized.specialName,
        options.profile ?? "ergenç-uzun",
      )
      const withStress = !options.broad && rules.stress
        ? addStress(transcribed, stressWord, normalized.specialName)
        : transcribed
      return options.broad ? `/${withStress}/` : `[${withStress}]`
    })
    .join("")
}

export function transcribe(text: string, options?: TranscribeOptions & { trace?: false }): string
export function transcribe(text: string, options: TranscribeOptions & { trace: true }): TranscriptionTrace
export function transcribe(text: string, options: TranscribeOptions = {}): string | TranscriptionTrace {
  const detail = options.detail ?? "narrow"
  const register = options.register ?? "citation"
  const notation = options.notation ?? "textbook"
  const variants = options.variants ?? "primary"
  const analysis = options.analysis ?? "surface"
  const boundaries = options.boundaries ?? "preserve"
  const evidence = options.evidence ?? "none"

  const legacyOptions: TranscriptionOptions = {
    broad: detail !== "narrow",
    profile: notation === "legacy" ? "legacy" : "ergenç-uzun",
    rules: detail === "traditional"
      ? { allophones: false, assimilation: true, aspiration: false, stress: false }
      : undefined,
  }
  const output = turkishToIPA(text, legacyOptions)

  if (!options.trace) return output

  return {
    input: text,
    normalized: normalizeTurkishInput(text).word,
    output,
    detail,
    register,
    notation,
    variants,
    analysis,
    boundaries,
    evidence,
    decisions: [{ rule: "C02.compatibility", before: text, after: output }],
  }
}
