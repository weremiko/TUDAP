import { acceptsTail, harmony, plain, vowel, type RecordStep } from "./morphology.ts"
import { lookup } from "./evidence.ts"
const verbs = new Set(
  "gel yap sat sev gid gör dön al ol oku söyle yaz çalış bul bil ver anla başla dile sakla ara gözle kolla etkile görme alma git de ye bekle iste".split(
    " ",
  ),
)
// Kaynağın 280. sayfasındaki yazıya geçmeyen daralmalar. + sınırı, bilinmeyen gövdeye de izin verir.
export function reduce(w: string, experimental: boolean, log: RecordStep, cut = -1, choice = 0) {
  if (experimental) {
    for (const kind of ["aktarım", "türeme", "değişke"]) {
      const v = lookup(w, kind, log, choice)
      if (v) return v
    }
  }
  const fixed = lookup(w, "akıcı", log)
  if (fixed) return fixed
  if (w.startsWith("kahve") && acceptsTail("kahve", w.slice(5))) {
    const to = "kaːve" + w.slice(5)
    log("EU252.h", w, to)
    return to
  }
  let s = w
  function change(id: string, to: string) {
    if (to !== s) {
      log(id, s, to)
      s = to
    }
  }
  if (/^[a-zçğıöşü]+[ıiuü]yor$/.test(s)) change("EU227/271.r", s.slice(0, -1))
  const fut = s.match(
    /^(.+?)(y?)(acak|ecek|acağ|eceğ)(ım|im|ız|iz|lar|ler|sin|sın|siniz|sınız|ti|tı|miş|mış)?$/,
  )
  if (fut && (verbs.has(fut[1]) || cut === fut[1].length)) {
    const [, base, y, end, suffix = ""] = fut
    const narrow = y && /[ae]$/.test(base)
    let stem = base
    if (narrow) {
      stem = base.slice(0, -1) + (base.endsWith("e") ? "i" : "ı")
      change("EU280.y", stem + y + end + suffix)
    }
    const v = narrow ? (experimental ? "y" + end[0] : "") : y + harmony(base).I
    change(
      "EU281.AcAk",
      stem + v + "c" + end[2] + (end.endsWith("ğ") && suffix ? "ː" + suffix.slice(1) : "k" + suffix),
    )
  } else {
    const y = s.match(/^(.+[ae])y(an|en|erek|arak|alım|elim|a|e)$/)
    if (y && (verbs.has(y[1]) || ["bura", "şura", "orta"].includes(y[1]) || cut === y[1].length)) {
      const base = y[1]
      change(
        "EU280.y",
        base.slice(0, -1) + (base.endsWith("e") ? "i" : base === "kolla" ? "u" : "ı") + "y" + y[2],
      )
    }
  }
  if (/^söyle(?:di|me|miş|r|n)/.test(s)) change("EU211.y", s.replace(/^söyle/, "söːle"))
  change("EU265.nl", s.replace(/nl/g, "nn"))
  change("EU266.zs", s.replace(/zs/g, "ss"))
  change("EU266.ts", s.replace(/^(ya|tü)ts/, "$1ss"))
  change("EU266.cz", s.replace(/^ecz/, "ezz"))
  change("EU262.şy", s.replace(/^eşya/, "eşşa"))
  change("EU266.rl", s.replace(/rl(?=ar$|er$)/, "ll"))
  return s
}
export function phrase(a: string, b: string, log: RecordStep, extensions = true): string[] | undefined {
  const x = plain(a),
    y = plain(b),
    key = x + " " + y
  if (extensions && key === "sabaha kadar") {
    log("TUDAP.sabah-h", key, "sabaː kadar")
    return ["sabaː", "kadar"]
  }
  const exact = lookup(key, "öbek", log)
  if (exact) return exact.split(" ")
  if (["idi", "imiş", "ise", "iken", "ile"].includes(y)) {
    const h = harmony(x)
    const tail: Record<string, string> = {
      idi: h.D + h.I,
      imiş: "m" + h.I + "ş",
      ise: "s" + h.A,
      iken: "ken",
      ile: "l" + h.A,
    }
    const to = x + (vowel(x.slice(-1)) ? "y" : "") + tail[y]
    log("EU282-283.ardıl", key, to)
    return [to]
  }
}
