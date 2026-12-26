import { acceptsTail, harmony, plain, vowel, type RecordStep } from "./morphology.ts"

// Sözcüğün düzenli sesletimi ve isteğe bağlı akıcı biçimi ayrı tutulur.
// Çıktı burada hâlâ yazıbirimlerden oluşur. ː işareti önceki çekirdeğe bağlanır.
const shortForms = new Map(
  Object.entries({
    burada: "burda",
    nerede: "nerde",
    dışarıda: "dışarda",
    içeride: "içerde",
    yukarıdan: "yukardan",
    ileride: "ilerde",
    kayısı: "kaysı",
    gazete: "gaste",
    tükürük: "tükrük",
    çiftçi: "çifçi",
    rastlamak: "raslamak",
    ağabey: "aːbi",
    hanımefendi: "hamfendi",
    pekiyi: "peki",
    böyle: "böːle",
    şöyle: "şöːle",
    söyle: "söːle",
    daha: "daː",
    kahve: "kaːve",
    allahaısmarladık: "alasmaldık",
    buyurun: "buyrun",
  }),
)
const variants = new Map(
  Object.entries({
    kibrit: "kirbit",
    yanlış: "yalnış",
    kirpik: "kiprik",
    perhiz: "pehriz",
    ekşi: "eşki",
    film: "filim",
    elektrik: "elektirik",
    nötr: "nötür",
    turizm: "turizim",
    saat: "sahat",
    elbette: "helbette",
    pamuk: "pambuk",
    tüfek: "tüfenk",
    puan: "puvan",
  }),
)
const licensedFuture = new Set(
  "gel yap sat sev gid gör dön al ol oku söyle yaz çalış bul bil ver anla".split(" "),
)
export function reduce(w: string, experimental: boolean, log: RecordStep) {
  let s = shortForms.get(w) ?? w
  if (s === w && w.startsWith("kahve") && acceptsTail("kahve", w.slice(5))) s = "kaːve" + w.slice(5)
  if (experimental) s = variants.get(s) ?? s
  if (s !== w) log("EU269-276/283.variant", w, s)
  const before = s
  if (/[ıiuü]yor$/.test(s)) s = s.slice(0, -1)
  const future = s.match(/^(.+?)(y?)(acak|ecek|acağ|eceğ)(ım|im|ız|iz|lar|ler|sin|sın)?$/)
  if (future && licensedFuture.has(future[1])) {
    const [, base, link, ending, suffix = ""] = future
    const h = harmony(base)
    // Gelecek zamanın kısa biçimi yalnız tanınan fiil gövdesinde.
    s =
      base +
      link +
      h.I +
      "c" +
      ending[2] +
      (ending.endsWith("ğ") && suffix ? "ː" + suffix.slice(1) : "k" + suffix)
  }
  if (before !== s) log("EU227/281.reduction", before, s)
  const old = s
  s = s
    .replace(/nl/g, "nn")
    .replace(/zs/g, "ss")
    .replace(/^(ya|tü)ts/, "$1ss")
    .replace(/^ecz/, "ezz")
    .replace(/^eşya/, "eşşa")
    .replace(/rl(?=ar$|er$)/, "ll")
  if (old !== s) log("EU261-265.assimilation", old, s)
  return s
}

const joint = new Map(
  Object.entries({
    "allaha ısmarladık": "alasmaldık",
    "allahını seversen": "allaːsen",
    "bir şey": "bi şey",
    "bir tane": "bi tane",
    "bir daha": "bi daː",
    "emir etmek": "emretmek",
    "hüküm etmek": "hükmetmek",
    "kahır etmek": "kahretmek",
    "kayıp etmek": "kaybetmek",
    "ne için": "niçin",
    "ne ise": "neyse",
    "ne asıl": "nasıl",
    "bu ile": "böyle",
    "şu ile": "şöyle",
    "o ile": "öyle",
    "yurt içi": "yurdiçi",
    "ant içmek": "andiçmek",
    "tat almak": "tadalmak",
    "harp etmek": "harbetmek",
  }),
)
// Bir çiftin eşleştirilmesi için aradaki ayırıcı yalnız yatay boşluk olmalı.
export function phrase(a: string, b: string, log: RecordStep): string[] | undefined {
  const key = plain(a) + " " + plain(b)
  let to = joint.get(key)
  if (key === "sabaha kadar") {
    // Kullanıcı örneği. s. 206/252'deki h kaybından türetilen uygulama varsayımı.
    log("TUDAP.sabah-h", key, "sabaː kadar")
    return ["sabaː", "kadar"]
  }
  const x = plain(a),
    y = plain(b)
  if (!to && ["idi", "imiş", "ise", "iken", "ile"].includes(y)) {
    const h = harmony(x)
    const tail: Record<string, string> = {
      idi: h.D + h.I,
      imiş: "m" + h.I + "ş",
      ise: "s" + h.A,
      iken: "ken",
      ile: "l" + h.A,
    }
    to = x + (vowel(x.slice(-1)) ? "y" : "") + tail[y]
  }
  if (to) {
    log("EU269/272/279/281-283.phrase", key, to)
    return to.split(" ")
  }
}
