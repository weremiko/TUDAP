// Ortak katman yalnız yazım ve açık biçimbirim sınırlarını çözer.
// Kitabın ses olayları ile WikiPron'un ses modeli birbirine girdi vermez.
export type Step = { rule: string; before: string; after: string }
export type RecordStep = (rule: string, before: string, after: string) => void
export const vowel = (c: string) => !!c && "aeıioöuüâîû".includes(c)
export const front = (c: string) => !!c && "eiöüî".includes(c)
export const round = (c: string) => !!c && "oöuüû".includes(c)
export const lower = (x: string) =>
  x
    .normalize("NFC")
    .replace(/i\u0307/g, "i")
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLowerCase()
export const plain = (s: string) => lower(s).replace(/[’'ʼ+]/g, "")
export const nuclei = (s: string) => Array.from(s).filter(vowel)
const loss = new Map(
  Object.entries({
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
    beyin: "beyn",
    beniz: "benz",
    kayın: "kayn",
    emir: "emr",
    kahır: "kahr",
  }),
)
const voiced = new Set("dip uç tat güç yurt ant renk denk kalp kap gök çok dört".split(" "))
const stable = new Set(
  "ip göç ok hukuk millet devlet sanat saat kanıt sepet bulut bisiklet karşıt konut cumhuriyet evrak merak fırsat".split(
    " ",
  ),
)
const exceptionalFront = new Set(
  "saat rol gol kalp hayal harf alkol seyahat dikkat hakikat sanatkâr hâl".split(" "),
)
const softened: Record<string, string> = { p: "b", ç: "c", t: "d", k: "ğ" }
const small = new Map(
  Object.entries({
    dar: "daracık",
    az: "azıcık",
    bir: "biricik",
    genç: "gencecik",
    gül: "gülücük",
    öp: "öpücük",
  }),
)
const geminate = new Set("hak ret his af sır zan hat".split(" "))

export function harmony(s: string) {
  const last = nuclei(s).pop() || "a"
  const f = front(last) || exceptionalFront.has(s)
  return {
    A: f ? "e" : "a",
    I: f ? (round(last) ? "ü" : "i") : round(last) ? "u" : "ı",
    D: /[fstkçşhp]$/.test(s) ? "t" : "d",
    C: /[fstkçşhp]$/.test(s) ? "ç" : "c",
  }
}

// Üretim yalnız + ile belirtilen sınırda. Örn. soru+(y)I, kalem+lAr+DA.
// Literal küçük harfli ekler korunur. A, I, D, C değişkenleri büyük harflidir.
function expand(base: string, pattern: string) {
  const v = vowel(base.slice(-1))
  let s = base,
    out = ""
  for (const ch of pattern
    .replace(/\(([yns])\)/g, v ? "$1" : "")
    .replace(/\(([IA])\)/g, v ? "" : "$1")) {
    const h = harmony(s)
    const c = ch === "A" || ch === "I" || ch === "D" || ch === "C" ? h[ch] : lower(ch)
    s += c
    out += c
  }
  return out
}

export function surface(raw: string, log: RecordStep, book: boolean) {
  const [head, ...parts] = raw.normalize("NFC").split("+")
  let s = plain(head)
  const name = /^[A-ZİŞĞÜÇÖÂÎÛ]/.test(head)
  const markedName = /['’ʼ]/.test(raw)
  const stem = plain(head.split(/[’'ʼ]/)[0])
  const cuts: number[] = []
  const suffixes: string[] = []
  for (const part of parts) {
    if (!part) continue
    let tail = expand(s, part)
    if (!tail) continue
    const before = s
    if (!markedName && !name && small.has(s) && /^(ç|c)[ıiuü]k$/.test(tail)) {
      const target = small.get(s)!
      s = target.slice(0, -3)
      tail = target.slice(-3)
    } else if (!markedName && !name && tail === "yor" && !vowel(s.slice(-1))) {
      if (s === "git" || s === "et") s = s.slice(0, -1) + "d"
      tail = harmony(s).I + "yor"
    } else if (!markedName && !name && /^yor/.test(tail) && /[ae]$/.test(s)) {
      s = s.slice(0, -1) + harmony(s.slice(0, -1)).I
    } else if (!markedName && !name && vowel(tail[0])) {
      if ((s === "kayıp" || s === "kayıb") && tail.startsWith("et")) s = "kayb"
      else if (loss.has(s)) s = loss.get(s)!
      else if (geminate.has(s)) s = s === "ret" ? "redd" : s + s.slice(-1)
      else if (!stable.has(s) && (voiced.has(s) || nuclei(s).length > 1) && /[pçtk]$/.test(s)) {
        s = s.slice(0, -1) + (s.endsWith("nk") ? "g" : softened[s.slice(-1)])
      }
    } else if (!markedName && /k$/.test(s) && /^(ç|c)[ıiuü]k$/.test(tail) && nuclei(s).length > 1) {
      s = s.slice(0, -1)
      tail = "c" + tail.slice(1)
    }
    cuts.push(s.length)
    suffixes.push(tail)
    s += tail
    log("morph.boundary", before + "+" + part, s)
  }
  if (book && !parts.length && !markedName && !name) {
    // Yüzeyde önceden düşmüş ünlüye tekrar dokunma.
    for (const [root, short] of loss) {
      if (
        s.startsWith(root) &&
        /^(?:[ıiuü](?:m|n|m[ıiuü]z|n[ıiuü]z|n[ıiuü]n|n[ae]|nd[ae]n?)?|[ae])$/.test(
          s.slice(root.length),
        ) &&
        s !== "gönüle"
      ) {
        const after = short + s.slice(root.length)
        log("EU269.syncope", s, after)
        s = after
        break
      }
    }
  }
  return { word: s, name, markedName, stem, cuts, suffixes }
}

// Çekimli sözcükte sözlüksel niteliğin taşınması için kalan dizinin
// tamamı geçerli bir ek zinciri olmalı. Sonsuz önek eşleştirme yapılmaz.
export function acceptsTail(stem: string, tail: string): boolean {
  if (!tail) return true
  if (tail.length > 35) return false
  const layers = [
    ["lI", "sIz", "lIk", "CI", "lAş", "lA", "CA"],
    ["lAr"],
    ["(I)m", "(I)n", "(s)I", "(I)mIz", "(I)nIz", "lArI"],
    ["(y)A", "(y)I", "DA", "DAn", "(n)In", "(y)lA", "nA", "nI", "nDA", "nDAn", "CA"],
    ["ki"],
    ["lAr"],
    ["DIr", "(y)DI", "(y)mIş", "(y)sA", "(y)Im", "sIn", "(y)Iz", "sInIz", "ken"],
  ]
  let positions = new Set([0])
  for (const layer of layers) {
    const next = new Set(positions)
    for (const pos of positions) {
      const base = stem + tail.slice(0, pos)
      for (const form of layer) {
        const add = expand(base, form)
        if (tail.startsWith(add, pos)) {
          if (pos + add.length === tail.length) return true
          next.add(pos + add.length)
        }
      }
    }
    positions = next
  }
  return false
}
