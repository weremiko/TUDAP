export interface TranscriptionOptions {
  broad: boolean
  rules?: {
    allophones: boolean
    assimilation: boolean
    aspiration: boolean
    stress: boolean
  }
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
  return "aeıioöuüâîûAEIİOÖUÜÂÎÛ".includes(c)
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

function isFrontA(chars: string[], i: number): boolean {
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
  const darkInitial = ["lodos", "loş", "lokma", "lapa"]
  if (i === 0) return !darkInitial.some((stem) => word.startsWith(stem))
  const thinStems = [
    "kalp", "hayal", "hâl", "rol", "gol", "alkol", "normal", "selam", "hilal", "kemal",
  ]
  return thinStems.some((stem) => word.startsWith(stem))
}

function isNonFinalClosedE(chars: string[], i: number): boolean {
  let nextVowel = i + 1
  while (nextVowel < chars.length && !isVowel(chars[nextVowel])) nextVowel++
  if (nextVowel >= chars.length) return false
  const between = chars.slice(i + 1, nextVowel)
  return between.length > 0 && !between.includes("j") && between.some((c) => "lmnr".includes(c))
}

function isRoundVowel(c: string): boolean {
  // Yuvarlak ünlüler: o, ö, u, ü
  return "oöuüOÖUÜ".includes(c)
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

function applyGhRules(word: string): string {
  let result = word.replace(/eğ/g, "ej")
  result = result.replace(/([aeıioöuü])ğ\1/g, "$1ː")
  result = result.replace(/([aeıioöuü])ğ(?=[^aeıioöuü]|$)/g, "$1ː")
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
  // 1. Ön işleme zinciri
  const normalized = normalizeTurkishInput(rawWord)
  let word = normalized.word
  if (rules.assimilation) {
    word = applyContractions(word)
    word = applyLexicalLength(word)
    word = applyMetathesis(word)
    word = applyVowelDrop(word, normalized.specialName)
    word = applyGhRules(word)
    word = applyHDrop(word)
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
        result += isFrontA(chars, i) ? "aː" : "ɑː"
        continue
      }
      if (c === "î") { result += "iː"; continue }
      if (c === "û") { result += "uː"; continue }

      // ── /a/ ──
      // Artdamaksıl [ɑ] varsayılandır; açık l veya düzeltme işaretli palatal bağlamda [a].
      if (c === "a") {
        if (!rules.allophones) { result += "a"; continue }
        const afterIsGhOrLong = next === "ğ" || next === "ː" || next === "ˑ"
        const prevIsGhOrLong = prev === "ğ" || prev === "ː" || prev === "ˑ"
        const front = isFrontA(chars, i)

        if (afterIsGhOrLong || prevIsGhOrLong) {
          const mark = next === "ˑ" || prev === "ˑ" ? "ˑ" : "ː"
          result += front ? `a${mark}` : `ɑ${mark}`
        } else {
          result += front ? "a" : "ɑ"
        }
        continue
      }

      // ── /e/ ──
      // Son hece dışındaki, l/m/n/r ile kapanan hecede açık [ɛ]; diğerleri [e].
      if (c === "e") {
        if (!rules.allophones) { result += "e"; continue }
        result += isNonFinalClosedE(chars, i) ? "ɛ" : "e"
        continue
      }

      // ── /ı/ ──
      // Değişkesi yok: daima ortadil-düz-dar [ϊ]
      if (c === "ı") { result += rules.allophones ? "ϊ" : "ɯ"; continue }

      // ── /i/ ──
      // Kısa → açık [ɪ], uzun (ğ sonrası) → kapalı [i]
      if (c === "i") {
        if (!rules.allophones) { result += "i"; continue }
        const isLong = prev === "ğ" || next === "ː"
        result += isLong ? "i" : "ɪ"
        continue
      }

      // ── /o/ ──
      // Türkçe kökenli kısa → açık [ɔ], alıntı/uzun → kapalı [o]
      if (c === "o") {
        if (!rules.allophones) { result += "o"; continue }
        const isLong = prev === "ğ" || next === "ː"
        result += isLong ? "o" : "ɔ"
        continue
      }

      // ── /ö/ ──
      // Açık [œ] (genel), kapalı [ø] (uzun/ğ sonrası); sözcük sonunda kullanılmaz (Türkçe kısıtı)
      if (c === "ö") {
        if (!rules.allophones) { result += "ö"; continue }
        const isLong = prev === "ğ" || next === "ː"
        result += isLong ? "ø" : "œ"
        continue
      }

      // ── /u/ ──
      // Kısa → açık [U], alıntı/uzun (ğ sonrası veya uzatma) → [ʊ:] veya [ʊ]
      if (c === "u") {
        if (!rules.allophones) { result += "u"; continue }
        const isLong = prev === "ğ" || next === "ː"
        result += isLong ? "ʊ:" : "U"
        continue
      }

      // ── /ü/ ──
      // Açık [Y], kapalı [y] (uzun/ğ sonrası)
      if (c === "ü") {
        if (!rules.allophones) { result += "y"; continue }
        const isLong = prev === "ğ" || next === "ː"
        result += isLong ? "y" : "Y"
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
      result += "ː"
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
      const front = !palatalizationException && rules.allophones &&
                    ((prev.length > 0 && REAL_FRONT_VOWELS.includes(prev)) ||
                    (next.length > 0 && REAL_FRONT_VOWELS.includes(next)) ||
                    (next === "a" && isFrontA(chars, i + 1)) ||
                    (next === "â" && isFrontA(chars, i + 1)))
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
                    (next === "a" && isFrontA(chars, i + 1)) ||
                    (next === "â" && isFrontA(chars, i + 1))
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
      const lexicalThin = isLexicalThinL(word, i)
      const prevIsFrontA = prev === "a" || prev === "â" ? isFrontA(chars, i - 1) : false
      const nextIsFrontA = next === "a" || next === "â" ? isFrontA(chars, i + 1) : false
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

    // ── /f, v/ – dudaksıllaşma ──
    if (c === "f") {
      if (!rules.allophones) { result += "f"; continue }
      const roundCtx = isRoundVowel(prev) || isRoundVowel(next)
      result += roundCtx ? "ɸ" : "f"
      continue
    }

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
      if (isVowel(prev) && isVowel(next)) {
        result += "ɦ"
      } else if (isVowel(next)) {
        result += "h"
      } else if (isFrontVowel(prev)) {
        result += "ç"
      } else if (isBackVowel(prev)) {
        result += "x"
      } else {
        result += "h"
      }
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

const IPA_VOWEL_CHARS = "aɑeɛæɯϊɪiɔøœʊUuʏYyoIα"
const IPA_LENGTH_MARKS = "ːˑ:."

function getIPAVowelGroups(transcribed: string): number[] {
  const starts: number[] = []
  let inVowel = false
  for (let i = 0; i < transcribed.length; i++) {
    const c = transcribed[i]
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

function prepareStressWord(word: string, rules: typeof DEFAULT_RULES, specialName: boolean): string {
  let result = word
  if (rules.assimilation) {
    result = applyContractions(result)
    result = applyLexicalLength(result)
    result = applyMetathesis(result)
    result = applyVowelDrop(result, specialName, true)
    result = applyGhRules(result)
    result = applyHDrop(result)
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
      const stressWord = prepareStressWord(normalized.word, rules, normalized.specialName)
      const withStress = !options.broad && rules.stress
        ? addStress(transcribed, stressWord, normalized.specialName)
        : transcribed
      return options.broad ? `/${withStress}/` : `[${withStress}]`
    })
    .join("")
}
