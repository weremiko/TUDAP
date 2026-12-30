import { front, round, vowel, nuclei, surface, type RecordStep } from "./morphology.ts"
import { lexical, compactHane, alwaysVoiced, initialStress, place } from "./lexicon.ts"
import { reduce } from "./speech.ts"

type Unit = { index: number; letter: string; sound: string; nucleus: boolean }
export type Accent = {
  primary?: number
  secondary?: number
  tones?: Record<number, string>
  duration?: Record<number, "short" | "half" | "long" | "extraShort">
}
export type Reading = {
  reading?: "general" | "chapter"
  fallback?: "keep" | "guess"
  olderE?: boolean
  syllables?: boolean
  accent?: Accent
  secondaryChoice?: number
  glottal?: boolean
  sourceOnly?: boolean
}
export type BookOptions = Reading & {
  narrow: boolean
  connected: boolean
  experimental: boolean
  aspiration: boolean
  stress: boolean
  assimilation: boolean
  ipa: boolean
  gh: "glide" | "offglide"
  next?: string
  prepared?: ReturnType<typeof surface>
  resyllabify?: boolean
  onLink?: (sound: string) => void
}

const broadV: Record<string, string> = {
  a: "a",
  e: "e",
  ı: "ï",
  i: "i",
  o: "o",
  ö: "ø",
  u: "u",
  ü: "y",
  â: "a",
  î: "i",
  û: "u",
}
const fixed: Record<string, string> = { c: "dʒ", ç: "tʃ", g: "ɡ", ş: "ʃ", j: "ʒ", y: "j" }
const stop: Record<string, string> = { b: "p", d: "t", c: "tʃ", g: "k" }
const preStress = /^(?:m[ae]|m[ıiuü]|s[ıiuü]n(?:[ıiuü]z)?|ken|c[ae]|ç[ae]|s[ae]|y?l[ae]|d[ıiuü]r)$/

const table: Record<string, string> = {
  a: "84-85",
  â: "84-85",
  e: "88-89",
  o: "94-95",
  ö: "99",
  i: "103",
  î: "103",
  ı: "107",
  u: "111-112",
  û: "111-112",
  ü: "115",
  p: "134",
  b: "134",
  t: "143",
  d: "143",
  k: "151",
  g: "151",
  v: "168",
  f: "168",
  s: "178",
  z: "178",
  ş: "188",
  j: "188",
  c: "198",
  ç: "198",
  h: "206",
  y: "211",
  m: "217",
  n: "217",
  r: "227",
  l: "233",
}
const sequence: Record<string, string> = {
  a: "auı",
  e: "ei",
  o: "au",
  ö: "eü",
  i: "ei",
  ı: "ıa",
  u: "ua",
  ü: "üe",
}
const tones: Record<string, string> = {
  extraHigh: "˥",
  high: "˦",
  mid: "˧",
  low: "˨",
  extraLow: "˩",
  rise: "˩˥",
  fall: "˥˩",
  highRise: "˦˥",
  lowRise: "˩˨",
  riseFall: "˧˦˧",
  down: "↓",
  up: "↑",
  globalRise: "↗",
  globalFall: "↘",
}
function prosody(
  units: Unit[],
  w: string,
  info: ReturnType<typeof surface>,
  log: RecordStep,
  o: BookOptions,
) {
  const vs = units.map((u, i) => (u.nucleus ? i : -1)).filter((v) => v >= 0)
  if (!vs.length) {
    log("review.no-nucleus", w, "çekirdek yok")
    return
  }
  const starts = vs.map((i, j) => (j === 0 ? 0 : i > vs[j - 1] + 1 && !units[i - 1].nucleus ? i - 1 : i))
  const shapes = starts.map((from, j) =>
    units
      .slice(from, starts[j + 1])
      .map((u) => (u.nucleus ? "Ü" : vowel(u.letter) ? "" : "Z"))
      .join(""),
  )
  log("EU250-251.syllables", w, shapes.join("."))
  if (shapes.some((x) => !/^Z?ÜZ{0,2}$/.test(x))) log("review.cluster", w, shapes.join("."))
  if (o.syllables) for (const j of starts.slice(1)) units[j].sound = "." + units[j].sound
  const manual = o.accent
  for (const [idx, d] of Object.entries(manual?.duration ?? {})) {
    const pos = vs[Number(idx) - 1]
    const mark = { short: "", half: "ˑ", long: "ː", extraShort: "̆" }[d]
    if (pos === undefined || typeof mark !== "string") {
      log("review.duration", idx, String(d))
      continue
    }
    const u = units[pos],
      old = u.sound
    u.sound = old.replace(/^(\.?.)([ːˑ̆]?)/u, "$1" + mark)
    log("input.duration", old, u.sound)
  }
  for (const [idx, tone] of Object.entries(manual?.tones ?? {})) {
    const end = (starts[Number(idx)] ?? units.length) - 1
    if (Object.hasOwn(tones, tone) && starts[Number(idx) - 1] !== undefined) {
      units[end].sound += tones[tone]
      log("input.tone", idx, tones[tone])
    } else log("review.tone", idx, tone)
  }
  if (manual?.secondary !== undefined) {
    const pos = starts[manual.secondary - 1]
    if (pos !== undefined && manual.primary !== manual.secondary) {
      units[pos].sound = units[pos].sound.replace(/^(\.?)/, "$1ˌ")
      log("input.secondary", w, String(manual.secondary))
    } else log("review.secondary", w, String(manual.secondary))
  }
  if (manual?.primary === undefined && (!o.stress || vs.length < 2 || !!manual)) return
  // Yüzeyde -mA hem eylem adı hem olumsuzluk olabilir. Anlam kararı vermeden
  // iki farklı vurgu yerini döndür. Açık ek sınırında önceki kural korunur.
  if (!manual && !info.suffixes.length && /^(?:gel|git|yap|yaz|oku|koş|bak|bekle|söyle|ara|çalış|konuş|al|kal|gör|sev|gül|bil|ver|dön|anla|aç|kapat)m[ae]$/.test(w)) {
    log("TUDAP.stress.ambiguous", w, String(vs.length - 1))
  }
  const placeStress = info.name ? place.get(info.stem) : undefined
  let target = vs.length - 1
  if (placeStress !== undefined)
    target = placeStress < 0 ? Math.max(0, nuclei(info.stem).length + placeStress) : placeStress
  else if (initialStress.has(w)) target = 0
  else if (w === "maalesef") target = vs.length - 2
  else {
    const s = info.suffixes.findIndex((x) => preStress.test(x))
    const yor = info.word.search(/[ıiuü]yor(?:um|sun|uz|sunuz|lar|du|muş)?$/) + 1
    const cut = s >= 0 ? info.cuts[s] : yor
    if (cut > 0) target = Math.max(0, vs.filter((i) => units[i].index < cut).length - 1)
  }
  target = Math.min(target, vs.length - 1)
  if (manual?.primary !== undefined) target = manual.primary - 1
  const start = starts[target]
  if (start === undefined) {
    log("review.primary", w, String(target + 1))
    return
  }
  units[start].sound = units[start].sound.replace(/^(\.?)/, "$1ˈ")
  log(manual?.primary ? "input.primary" : "TUDAP.stress", w, String(target + 1))
}

export function book(raw: string, o: BookOptions, log: RecordStep) {
  const info = o.prepared ?? surface(raw, log, true, o.fallback)
  let w = compactHane(info.word)
  if (w !== info.word) log("EU84/206/272.hane", info.word, w)
  if (o.connected && o.assimilation && !info.markedName)
    w = reduce(w, o.experimental, log, info.cuts[info.cuts.length - 1], o.secondaryChoice)
  const lex = lexical(w)
  const e = o.sourceOnly && lex?.entry.source.startsWith("TUDAP") ? undefined : lex?.entry
  if (/^(?:kar|hala|adet|alem|yar)$/.test(w))
    log("review.ambiguity", w, "anlam veya düzeltme işareti gerekli")
  if (w === "muaf") log("EU111.hiatus", w, "u+a")
  const chapter = o.reading === "chapter"
  const merged = new Set<number>()
  const divergent: Record<string, string> = {
    eğik: "89 / 253",
    eğitim: "89 / 253",
    eğer: "88 / 253",
    oğul: "94 / 97 / 253",
    ünlü: "115 / 116",
    güneş: "188 / 191",
    müjde: "193 / 194",
    gürbüz: "227 / 229",
    yankı: "211 / 212 / 217",
    algı: "233 / 237",
    niçin: "222 / 281",
    düğme: "115 / 252",
    daha: "206 / 252",
    sav: "168 / 173",
    cankurtaran: "217 / 264",
  }
  if (o.narrow && Object.hasOwn(divergent, w)) log("source.conflict", w, divergent[w])
  if (lex && e) log(lex.entry.source + ".stem", w, lex.stem)
  const ordinal: number[] = []
  let count = 0
  for (const ch of w) ordinal.push(vowel(ch) ? ++count : 0)
  const isFrontA = (i: number) => {
    if (w[i] !== "a" && w[i] !== "â") return false
    if (e?.backA?.includes(ordinal[i])) return false
    if (e?.frontA?.includes(ordinal[i])) return true
    return w[i] === "â" && /[kgl]/.test(w[i - 1] || "")
  }
  const units: Unit[] = []
  let previousV = ""
  for (let i = 0; i < w.length; i++) {
    const at = i,
      c = w[i],
      p = w[i - 1] || "",
      n = w[i + 1] || "",
      z = w[i + 2] || ""
    const k = ordinal[i],
      last = !n
    if (c === "ː" || c === "ˑ") continue
    if (vowel(c)) {
      previousV = c
      let length = /[âîû]/.test(c) || e?.long?.includes(k) ? "ː" : e?.half?.includes(k) ? "ˑ" : ""
      if (lex?.stem === "cila" && w !== "cila" && k === 2 && !chapter) length = ""
      if (chapter && w === "düğme" && k === 1) length = "ː"
      if (chapter && w === "niçin" && k === 1) length = "ː"
      let glide = "",
        shift = false
      if (n === "ː" || n === "ˑ") {
        length = n
        i++
      } else if (n === "ğ") {
        i++
        if (vowel(z) && sequence[c] && !sequence[c].includes(z)) log("review.ğ", c + "ğ" + z, "dağılım dışı")
        if (c === "ö" && z && !vowel(z) && !/[lrm]/.test(z)) log("review.öğ", c + "ğ" + z, "s. 99")
        if (c === "e" && z && (!vowel(z) || /[ei]/.test(z))) {
          glide = o.gh === "offglide" && o.narrow ? "∙I" : "j"
          if (glide === "∙I" && z === "i" && chapter) i++
          else if (glide === "∙I" && z === "i") merged.add(at + 2)
        } else if (o.experimental && /^k[aâ]ğıt$/.test(w) && z === "ı") {
          length = "ː"
          i++
          log("EU260.ağı", w, "aː")
        } else if (c === "ı" && z === "ı" && /^yığıl/.test(w) && at === 1 && o.narrow) {
          glide = "o̯ʊ̯"
          i++
        } else if (c === z) {
          length = "ː"
          i++
        } else if (!z) length = "ː"
        else if (!vowel(z)) length = length || "ˑ"
        else {
          shift = true
          merged.add(at + 2)
        }
        log(
          c === "e" && glide === "∙I" ? "EU89.ğ" : "EU252-254.ğ",
          w.slice(at, i + 1) + (shift ? z : ""),
          c + length + glide + (shift ? z : ""),
        )
      } else if (n === "y" && !vowel(z) && !(!z && vowel(o.next || "")) && o.narrow) {
        i++
        if (c === "i") length = "ː"
        else glide = "∙I"
        log("EU211.y", c + "y", c + length + glide)
      }
      let x = broadV[c]
      if (o.narrow) {
        const tense = !!length || shift || !!glide || (w === "muaf" && at === 1)
        if (c === "a" || c === "â") x = isFrontA(at) ? "a" : "ɑ"
        if (c === "e") {
          const open =
            e?.openE?.includes(k) || glide === "∙I" || (!length && !glide && (k > 1 || count === 1))
          x = e?.closedE?.includes(k) ? "e" : open ? "ɛ" : "e"
          if (o.olderE && last && !length && !glide && x === "ɛ") {
            x = "æ"
            log("EU88.older", c, x)
          }
        }
        if (c === "i") x = length ? "i" : "ɪ"
        if (c === "o") x = tense && !(chapter && w === "oğul") ? "o" : "ɔ"
        if (c === "ö") x = tense ? "ø" : "œ"
        if (c === "u") x = tense && !(chapter && w === "uydurma") ? "u" : "ʊ"
        if (c === "ü") x = tense || (chapter && w === "ünlü") ? "y" : "ʏ"
      }
      // Fonemik gösterimde bağlama bağlı yarı uzunluk bastırılır.
      if (!o.narrow && length === "ˑ" && !e?.half?.includes(k)) length = ""
      const off = glide === "∙I" && o.ipa ? "ɪ̯" : glide
      const value = x + length + (off === "j" ? "" : off)
      // V₁ğV₂ kayması tek vurgu alanıdır. Yazılı şiir, saat gibi ayrı
      // ünlüler bu kola girmez. eğ için j çözümlemesinde ikinci çekirdek bağımsızdır.
      const dependent = merged.has(at) || (w === "muaf" && at === 2)
      units.push({ letter: c, index: at, nucleus: !dependent, sound: value })
      if (off === "j") units.push({ letter: "ğ", index: at + 1, nucleus: false, sound: "j" })
      log("EU" + table[c] + ".vowel." + k, c, value)
      continue
    }
    if (c === "ğ") {
      // Başta ya da ünsüz sonrasında bağlamsız ğ
      units.push({ index: i, letter: c, sound: "⟨ğ⟩", nucleus: false })
      log("review.unlicensed-ğ", c, "⟨ğ⟩")
      continue
    }
    const left = p === "ː" || p === "ˑ" || p === "ğ" ? previousV : p
    const adjacent = vowel(n) ? n : vowel(left) ? left : ""
    const context = adjacent || previousV
    const link = last && o.connected && o.assimilation ? o.next || "" : ""
    if (vowel(link)) log("EU284.link", c + " " + link, c + "‿" + link)
    let x = fixed[c] ?? c
    if (
      last &&
      !vowel(link) &&
      stop[c] &&
      !(o.sourceOnly ? ["ad", "yad", "öd", "sac", "tac", "hac"].includes(w) : alwaysVoiced.has(w))
    ) {
      x = stop[c]
      log("EU251/279.final", c, x)
    }
    if (o.narrow) {
      if (c === "k" || c === "g") {
        let palatal = front(context) || context === "â" || context === "û" || e?.palatal?.includes(i + 1)
        if (e?.velar?.includes(i + 1)) palatal = false
        if (c === "k") x = palatal ? "c" : "k"
        else if (x === "k") x = palatal ? "c" : "k"
        else if (!last || vowel(link) || !alwaysVoiced.has(w)) x = palatal ? "ɟ" : "ɡ"
      }
      if (!o.sourceOnly && c === "t" && w === "saat" && last) x = "tʲ"
      if (o.aspiration && "ptk".includes(c) && vowel(n) && (i === 0 || (!o.sourceOnly && vowel(left)))) {
        log(i === 0 ? "EU134/143/151.aspiration" : "TUDAP.medial-aspiration", x, x + "ʰ")
        x += "ʰ"
      }
      if (c === "d" && n === "l" && (w.startsWith("ödlek") || o.experimental)) x = "t"
      if (c === "z" && last && !vowel(link)) x = "z̥"
      if (c === "r")
        x = i === 0 ? "r" : last && !vowel(link) ? (o.ipa ? "ɾ̝̊" : "ɣ") : o.ipa || o.sourceOnly ? "ɾ" : "ɼ"
      if (c === "l") {
        const thin =
          e?.thin?.includes(i + 1) ||
          front(context) ||
          isFrontA(i + 1) ||
          (!vowel(n) && isFrontA(i - 1)) ||
          context === "â" ||
          context === "û" ||
          (i === 0 && !/^(?:loş|lodos|lapa)/.test(w))
        x = thin ? "l" : "ɫ"
      }
      if (c === "h") x = chapter && w === "daha" ? "h" : adjacent ? (front(adjacent) ? "ç" : "x") : "h"
      if (c === "n" && o.assimilation) {
        const right = n || link
        if (right === "b" || (!o.sourceOnly && right === "p")) x = "m"
        else if (/[fv]/.test(right)) x = "ɱ"
        else if (/[kg]/.test(right)) x = "ŋ"
        if (chapter && w === "cankurtaran" && i === 2) x = "ɱ"
        if (x !== c)
          log(
            right === "b" ? "EU264-265.nb" : right === "p" ? "TUDAP.np" : "EU217.nasal",
            c + right,
            x + right,
          )
      }
      if (c === "v") {
        // s. 168'deki ν işaretinin IPA karşılığı yaklaşık olarak [ʋ].
        // Tablodaki övünç gibi iki yuvarlak ünlülü örnekleri de kapsa.
        const glide = vowel(left) && vowel(n) && (round(left) || round(n) || w === "cevap")
        x = glide || w === "av" || (w === "sav" && !chapter) ? (chapter && !o.ipa ? "ν" : "ʋ") : "v"
      }
    }
    if (x !== c || table[c]) log("EU" + (table[c] ?? "") + "." + c, c, x)
    else log("review.symbol", c, "Türkçe abece dışı")
    if (o.narrow && c === n && vowel(left) && vowel(z) && "bdkptcçfhsvyzrmnşl".includes(c))
      log(
        "EU285-286.geminate",
        c + n,
        "mnşl".includes(c) ? "full" : "hsvyzr".includes(c) ? "partial" : "weak-first",
      )
    units.push({ index: i, letter: c, nucleus: false, sound: x })
  }
  if (o.narrow) prosody(units, w, info, log, o)
  if (o.glottal && vowel(w[0]) && units.length) {
    units[0].sound = units[0].sound.replace(/^([ˈˌ]?)/, "$1ʔ")
    log("EU284.onset", w, "ʔ")
  }
  const end = units[units.length - 1]
  if (
    end &&
    !end.nucleus &&
    !vowel(end.letter) &&
    end.letter !== "ğ" &&
    vowel(o.next || "") &&
    units.some((u) => u.nucleus)
  ) {
    const pitch = end.sound.match(/[˥˦˧˨˩↓↑↗↘]+$/u)?.[0] ?? ""
    o.onLink?.(pitch ? end.sound.slice(0, -pitch.length) : end.sound)
    if (o.resyllabify) {
      units.pop()
      if (pitch && units.length) units[units.length - 1].sound += pitch
    }
  }
  return units.map((u) => u.sound).join("")
}
