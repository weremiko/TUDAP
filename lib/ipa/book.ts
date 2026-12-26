import { front, round, vowel, nuclei, surface, type RecordStep } from "./morphology.ts"
import { lexical, compactHane, alwaysVoiced, initialStress, place } from "./lexicon.ts"
import { reduce } from "./speech.ts"

type Unit = { index: number; letter: string; sound: string; nucleus: boolean }
export type BookOptions = {
  narrow: boolean
  connected: boolean
  experimental: boolean
  aspiration: boolean
  stress: boolean
  assimilation: boolean
  ipa: boolean
  gh: "glide" | "offglide"
  next?: string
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

function stress(units: Unit[], w: string, info: ReturnType<typeof surface>, log: RecordStep) {
  const vs = units.map((u, i) => (u.nucleus ? i : -1)).filter((v) => v >= 0)
  if (vs.length < 2) return
  const placeStress = info.name ? place.get(info.stem) : undefined
  let target = vs.length - 1
  if (placeStress !== undefined)
    target = placeStress < 0 ? Math.max(0, nuclei(info.stem).length + placeStress) : placeStress
  else if (initialStress.has(w)) target = 0
  else if (w === "maalesef") target = vs.length - 2
  else {
    const s = info.suffixes.findIndex((x) => preStress.test(x))
    const yor = info.word.search(/yor(?:um|sun|uz|sunuz|lar|du|muş)?$/)
    const cut = s >= 0 ? info.cuts[s] : yor
    if (cut > 0) target = Math.max(0, vs.filter((i) => units[i].index < cut).length - 1)
  }
  target = Math.min(target, vs.length - 1)
  let start = vs[target]
  if (target === 0) start = 0
  else if (start > vs[target - 1] + 1 && units[start - 1].letter !== "ğ") start--
  // Birleşik ünsüz, soluk ve süre işaretleri tek birime bağlıdır.
  const x = units[start].sound
  units[start].sound = "ˈ" + x
  log("TUDAP.stress", w, String(target + 1))
}

export function book(raw: string, o: BookOptions, log: RecordStep) {
  const info = surface(raw, log, true)
  let w = compactHane(info.word)
  if (w !== info.word) log("EU84/206/272.hane", info.word, w)
  if (o.connected && o.assimilation && !info.markedName) w = reduce(w, o.experimental, log)
  const lex = lexical(w)
  const e = lex?.entry
  if (lex) log(lex.entry.source + ".stem", w, lex.stem)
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
      let glide = "",
        shift = false
      if (n === "ː" || n === "ˑ") {
        length = n
        i++
      } else if (n === "ğ") {
        i++
        if (c === "e") {
          glide = o.gh === "offglide" && o.narrow ? "∙I" : "j"
        } else if (c === "ı" && z === "ı" && /^yığıl/.test(w) && at === 1 && o.narrow) {
          glide = "o̯ʊ̯"
          i++
        } else if (c === z) {
          length = "ː"
          i++
        } else if (!z) length = "ː"
        else if (!vowel(z)) length = length || "ˑ"
        else shift = true
        log("EU252-254.ğ", w.slice(at, i + 1), c + length + glide)
      } else if (n === "y" && !vowel(z) && o.narrow) {
        i++
        if (c === "i") length = "ː"
        else glide = "∙I"
        log("EU211.y", c + "y", c + length + glide)
      }
      let x = broadV[c]
      if (o.narrow) {
        const tense = !!length || shift || !!glide
        if (c === "a" || c === "â") x = isFrontA(at) ? "a" : "ɑ"
        if (c === "e") {
          const open =
            e?.openE?.includes(k) || glide === "∙I" || (!length && !glide && (k > 1 || count === 1))
          x = e?.closedE?.includes(k) ? "e" : open ? "ɛ" : "e"
        }
        if (c === "i") x = length ? "i" : "ɪ"
        if (c === "o") x = tense ? "o" : "ɔ"
        if (c === "ö") x = tense ? "ø" : "œ"
        if (c === "u") x = tense ? "u" : "ʊ"
        if (c === "ü") x = tense ? "y" : "ʏ"
      }
      // Fonemik gösterimde bağlama bağlı yarı uzunluk bastırılır.
      if (!o.narrow && length === "ˑ" && !e?.half?.includes(k)) length = ""
      const off = glide === "∙I" && o.ipa ? "ɪ̯" : glide
      const value = x + length + (off === "j" ? "" : off)
      // V₁ğV₂ kayması tek vurgu alanıdır. Yazılı şiir, saat gibi ayrı
      // ünlüler bu kola girmez. eğ için j çözümlemesinde ikinci çekirdek bağımsızdır.
      const dependent = at > 1 && p === "ğ" && vowel(w[at - 2]) && w[at - 2] !== "e"
      units.push({ letter: c, index: at, nucleus: !dependent, sound: value })
      if (off === "j") units.push({ letter: "ğ", index: at + 1, nucleus: false, sound: "j" })
      if (value !== c) log("EU84-115.vowel." + k, c, value)
      continue
    }
    if (c === "ğ") {
      // Başta ya da ünsüz sonrasında bağlamsız ğ
      units.push({ index: i, letter: c, sound: "ɰ", nucleus: false })
      log("fallback.unlicensed-ğ", c, "ɰ")
      continue
    }
    const left = p === "ː" || p === "ˑ" || p === "ğ" ? previousV : p
    const adjacent = vowel(n) ? n : vowel(left) ? left : ""
    const context = adjacent || previousV
    const link = last && o.connected && o.assimilation ? o.next || "" : ""
    if (vowel(link)) log("EU284.link", c + " " + link, c + "‿" + link)
    let x = fixed[c] ?? c
    if (last && !vowel(link) && stop[c] && !alwaysVoiced.has(w)) x = stop[c]
    if (o.narrow) {
      if (c === "k" || c === "g") {
        let palatal = front(context) || context === "â" || context === "û" || e?.palatal?.includes(i + 1)
        if (e?.velar?.includes(i + 1)) palatal = false
        if (c === "k") x = palatal ? "c" : "k"
        else if (x === "k") x = palatal ? "c" : "k"
        else if (!last || !alwaysVoiced.has(w)) x = palatal ? "ɟ" : "ɡ"
      }
      if (c === "t" && w === "saat" && last) x = "tʲ"
      if (o.aspiration && "ptk".includes(c) && vowel(n) && (i === 0 || vowel(left))) x += "ʰ"
      if (c === "d" && w === "ödlek") x = "t"
      if (c === "z" && last && !vowel(link)) x = "z̥"
      if (c === "r") x = i === 0 ? "r" : last && !vowel(link) ? (o.ipa ? "ɾ̝̊" : "ɣ") : o.ipa ? "ɾ" : "ɼ"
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
      if (c === "h") x = adjacent ? (front(adjacent) ? "ç" : "x") : "h"
      if (c === "n" && o.assimilation) {
        const right = n || link
        if (/[bp]/.test(right)) x = "m"
        else if (/[fv]/.test(right)) x = "ɱ"
        else if (/[kg]/.test(right)) x = "ŋ"
        if (o.experimental && w === "cankurtaran" && i === 2) x = "ɱ"
      }
      if (c === "v") {
        // s. 168'deki ν işaretinin IPA karşılığı yaklaşık olarak [ʋ].
        // Tablodaki övünç gibi iki yuvarlak ünlülü örnekleri de kapsa.
        const glide = vowel(left) && vowel(n) && (round(left) || round(n) || w === "cevap")
        x = glide || w === "av" ? "ʋ" : "v"
      }
    }
    if (x !== c) log("EU134-233." + c, c, x)
    if (c === n)
      log(
        "EU285-286.geminate",
        c + n,
        "mnşl".includes(c) ? "full" : "hsvyzr".includes(c) ? "partial" : "weak-first",
      )
    units.push({ index: i, letter: c, nucleus: false, sound: x })
  }
  if (o.narrow && o.stress) stress(units, w, info, log)
  return units.map((u) => u.sound).join("")
}
