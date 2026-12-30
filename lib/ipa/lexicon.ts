import { acceptsTail, vowel } from "./morphology.ts"

// IPA dizisi saklanmaz. Ünlü sırası ve harf konumu 1'den başlar.
// thin yalnız ilgili l'yi etkiler. Ek ünlülerine frontA taşınmaz.
export type Features = {
  frontA?: number[]
  backA?: number[]
  thin?: number[]
  long?: number[]
  half?: number[]
  openE?: number[]
  closedE?: number[]
  palatal?: number[]
  velar?: number[]
  source: string
}
const features = new Map<string, Features>()
function add(stems: string, value: Features) {
  for (const s of stems.split(" ")) features.set(s, value)
}
add("kapı abla soba kalın ağıt", { backA: [1, 2], source: "EU84-85/233/253" })
add("cila", { half: [2], frontA: [2], thin: [3], source: "EU85" })
add("kağıt kâğıt", { frontA: [1], palatal: [1], source: "EU85" })
add("reklam", { frontA: [2], thin: [4], palatal: [3], source: "EU85/233" })
add("alaka", { backA: [1, 3], frontA: [2], thin: [2], long: [2], source: "EU84" })
add("hakim", { backA: [1], long: [1], source: "EU84" })
add("dersane hastane eczane", { long: [2], source: "EU84/206/272" })
add("pastane postane", { backA: [1, 2], long: [2], source: "EU84" })
add("lamba", { frontA: [1], backA: [2], thin: [1], source: "EU233" })
add("lav", { frontA: [1], thin: [1], source: "EU233" })
add("kip", { velar: [1], source: "EU134" })
add("gol", { thin: [3], source: "EU233" })
add("kendi belki", { openE: [1], source: "EU89" })
add("memur temin tecil tesir", { half: [1], source: "EU88" })
add("itibaren", { half: [1], source: "EU103" })
add("rakım tahin", { half: [1], source: "EU206/227" })
add("tuğla tuğra uğramak", { long: [1], source: "EU111-112" })
add("lider", { half: [1], source: "EU103" })
add("lüfer nisan niçin", { half: [1], source: "EU222/233" })
add("öğretim", { closedE: [2], source: "EU217" })
add("öğretmen ödenek ödeme", { closedE: [2], source: "EU99" })
add("ilan", { frontA: [2], half: [1], thin: [2], source: "EU103" })
add("efsane", { half: [2], source: "EU88" })
add("ağrı", { long: [1], source: "EU84" })
// Önceki TÜDAP sürümünden aktarılan sözlüksel tercihler.
add("katip hatip sahip tarif", { frontA: [1], source: "TUDAP.a-i" })
add("lale", { long: [1], thin: [1, 3], frontA: [1], source: "TUDAP.loan" })
add("selam", { long: [2], thin: [3], frontA: [2], source: "TUDAP.loan" })
add("marul divan halit maalesef", { long: [1], source: "TUDAP.length" })
add("kimyasal siyasal", { half: [2], source: "TUDAP.length" })
add("kalp", { thin: [3], frontA: [1], source: "TUDAP.loan" })
add("rol", { thin: [3], source: "TUDAP.loan" })
add("alkol", { thin: [5], source: "TUDAP.loan" })
add("hayal kemal hilal", { thin: [5], frontA: [2], source: "TUDAP.loan" })
add("normal", { thin: [6], frontA: [2], source: "TUDAP.loan" })
add("hâl", { thin: [3], frontA: [1], source: "TUDAP.loan" })
const aliases = new Map(
  Object.entries({
    kağıd: "kağıt",
    kâğıd: "kâğıt",
    kalb: "kalp",
    sahib: "sahip",
    katib: "katip",
    hatib: "hatip",
  }),
)
const max = Math.max(...Array.from(features.keys(), (s) => s.length))
export function lexical(word: string) {
  for (let i = Math.min(max, word.length); i > 1; i--) {
    const chunk = word.slice(0, i)
    const stem = vowel(word[i]) ? (aliases.get(chunk) ?? chunk) : chunk
    const entry = features.get(stem)
    if (entry && acceptsTail(stem, word.slice(i))) return { stem, entry }
  }
  return undefined
}
export const hane = new Map(
  Object.entries({
    postahane: "postane",
    pastahane: "pastane",
    hastahane: "hastane",
    eczahane: "eczane",
    dershane: "dersane",
  }),
)
export function compactHane(w: string) {
  for (const [s, short] of hane)
    if (w.startsWith(s) && acceptsTail(s, w.slice(s.length))) return short + w.slice(s.length)
  return w
}
export const alwaysVoiced = new Set(
  "ad yad öd od had red sed med ced kod mod metod etüd lord sac hac tac lig jeolog blog".split(" "),
)
export const initialStress = new Set(
  "şimdi sonra önce bazen zaten henüz ancak yalnız hemen yine ayrıca gerçi sanki keşke hani işte öyle böyle şöyle nasıl niçin nerede hangi bütün acaba lütfen hayır teyze anne masa gazete pencere lokanta fabrika sinema tiyatro banka radyo lale âdet âlem hâlâ".split(
    " ",
  ),
)
export const place = new Map(
  Object.entries({
    tokat: 0,
    bodrum: 0,
    aydın: 0,
    konya: 0,
    bursa: 0,
    sivas: 0,
    izmir: 0,
    muğla: 0,
    istanbul: -2,
    antalya: -2,
    edirne: -2,
    ankara: -3,
    adana: -3,
    erzurum: -3,
    malatya: -3,
    amasya: -3,
    kanada: -3,
  }),
)
