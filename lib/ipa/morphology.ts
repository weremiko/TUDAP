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
    bahis: "bahs",
    kibir: "kibr",
    zehir: "zehr",
    keyif: "keyf",
    hapis: "haps",
    şükür: "şükr",
    devir: "devr",
    vakıf: "vakf",
    keşif: "keşf",
    nakil: "nakl",
    haciz: "hacz",
  }),
)
const attested = new Set(
  "dip ağaç uç tat umut kayık buzdolap çekiç geyik çorap araç yüzgeç güç geçit ant çok dört gözlük pamuk topluluk şarap tokat dert".split(
    " ",
  ),
)
const voiced = new Set(
  "dip uç tat güç yurt ant renk denk kalp kap gök çok dört dert kitap ağaç umut kayık buzdolap çekiç geyik çorap araç yüzgeç geçit gözlük tokat şarap kağıt kâğıt çocuk topluluk pamuk kulak cevap ilaç cenk tahrip hatip tabip üslup rakip talip muhtaç ihraç mevcut ecdat kanat kaşık yemek ekmek çiçek bilek kilit dolap yaprak askerlik balık bebek renk sokak kelebek armut yiğit kurt kaşık sahip kayıp".split(
    " ",
  ),
)
const stable = new Set(
  "ip iç kaç göç çit ilk ok hukuk millet devlet sanat saat kanıt sepet bulut bisiklet karşıt konut cumhuriyet evrak merak fırsat bilet paket dikkat hareket şefkat şiddet internet robot anket anıt hayat hayret pilot millet seyahat adalet".split(
    " ",
  ),
)
const exceptionalFront = new Set(
  "saat rol gol kalp hayal harf alkol seyahat dikkat hakikat sanatkâr hâl".split(" "),
)
const diminutive = new Set(
  "büyük ılık çabuk sağlık küçük yumuşak ufak alçak ayak sıcak yanak toparlak".split(" "),
)
const derived = new Map(
  Object.entries({
    "kavur+ul": "kavrul",
    "savur+ul": "savrul",
    "çağır+ıl": "çağrıl",
    "kavuş+ak": "kavşak",
    "bükül+üm": "büklüm",
    "süpür+üntü": "süprüntü",
    "sav+ın": "savun",
    "sav+ır": "savur",
    "kav+ır": "kavur",
    "kav+ış": "kavuş",
  }),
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
  let last = "a"
  for (let i = s.length - 1; i >= 0; i--)
    if (vowel(s[i])) {
      last = s[i]
      break
    }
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
  for (const ch of pattern.replace(/\(([yns])\)/g, v ? "$1" : "").replace(/\(([IA])\)/g, v ? "" : "$1")) {
    const h = harmony(s)
    const c = ch === "A" || ch === "I" || ch === "D" || ch === "C" ? h[ch] : lower(ch)
    s += c
    out += c
  }
  return out
}

export function surface(raw: string, log: RecordStep, book: boolean, fallback: "keep" | "guess" = "keep") {
  const [head, ...parts] = raw.normalize("NFC").split("+")
  let s = plain(head)
  const name = /^[A-ZİŞĞÜÇÖÂÎÛ]/.test(head)
  const markedName = /['’ʼ]/.test(raw)
  const stem = plain(head.split(/[’'ʼ]/)[0])
  const cuts: number[] = []
  const suffixes: string[] = []
  for (const part of parts) {
    if (!part) continue
    const expanded = expand(s, part)
    let tail = expanded
    if (!tail) continue
    const before = s
    let rule = ""
    const derivedForm = derived.get(s + "+" + tail)
    const open = !markedName && head !== "Tokat"
    if (open && derivedForm) {
      const split = derivedForm.length - tail.length
      s = derivedForm.slice(0, split)
      tail = derivedForm.slice(split)
      rule = /^(sav|kav)$/.test(before) ? "EU281.yuvarlak" : "EU268.düşme"
    } else if (open && small.has(s) && /^[çc][ıiuü]k$/.test(tail)) {
      const target = small.get(s)!
      s = target.slice(0, -3)
      tail = target.slice(-3)
      rule = "EU275-276.türeme"
    } else if (open && diminutive.has(s) && /^[çc][ıiuüae]k$/.test(tail)) {
      s = s.slice(0, -1)
      tail = "c" + tail.slice(1)
      rule = "EU270.k"
    } else if (open && /^(?:[ıiuü])?yor/.test(tail)) {
      tail = tail.replace(/^[ıiuü]yor/, "yor")
      if (!vowel(s.slice(-1))) {
        if (s === "git" || s === "et") s = s.slice(0, -1) + "d"
        tail = harmony(s).I + tail
      } else if (/[ae]$/.test(s)) {
        const left = s.slice(0, -1)
        s = left + (nuclei(left).length ? harmony(left).I : harmony(s).I)
      }
      rule = "EU280.yor"
    } else if (open && vowel(tail[0])) {
      if ((s === "kayıp" || s === "kayıb") && tail.startsWith("et")) {
        s = "kayb"
        rule = "EU269.kayıp"
      } else if (loss.has(s)) {
        s = loss.get(s)!
        rule = "burun alın omuz boyun göğüs ağız beyin gönül oğul beniz kayın emir hüküm kahır"
          .split(" ")
          .includes(before)
          ? "EU269.syncope"
          : "TUDAP.syncope"
      } else if (geminate.has(s)) {
        s = s === "ret" ? "redd" : s + s.slice(-1)
        rule = "TUDAP.double"
      } else if (/[pçtk]$/.test(s)) {
        const productive = cuts.length > 0 && /(?:l[ıiuü]k|[çc][ıiuü]k|[ae]c[ae]k)$/.test(s)
        if (
          !stable.has(s) &&
          (voiced.has(s) || productive || (fallback === "guess" && nuclei(s).length > 1))
        ) {
          rule = attested.has(s)
            ? "EU134/143/277-279.voicing"
            : voiced.has(s)
              ? "TUDAP.voicing"
              : productive
                ? "TUDAP.suffix-voicing"
                : "TUDAP.guess"
          s = s.slice(0, -1) + (s.endsWith("nk") ? "g" : softened[s.slice(-1)])
        } else
          rule = stable.has(s)
            ? ["ip", "iç", "kaç", "göç", "çit", "ilk", "ok", "sepet"].includes(s)
              ? "EU143/278.stable"
              : "TUDAP.stable"
            : "review.voicing"
      }
    }
    if (/[AIDC()]/.test(part)) log("EU248-249.harmony", part, expanded)
    if (rule) log(rule, before + "+" + expanded, s + tail)
    cuts.push(s.length)
    suffixes.push(tail)
    s += tail
    log("morph.boundary", before + "+" + part, s)
  }
  if (book && fallback === "guess" && !parts.length && !markedName && !name) {
    // Yüzeyde önceden düşmüş ünlüye tekrar dokunma.
    for (const [root, short] of loss) {
      if (
        s.startsWith(root) &&
        /^(?:[ıiuü](?:m|n|m[ıiuü]z|n[ıiuü]z|n[ıiuü]n|n[ae]|nd[ae]n?)?|[ae])$/.test(s.slice(root.length)) &&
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
