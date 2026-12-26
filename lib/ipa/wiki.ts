import { contexts } from "./model.ts"
import { front, vowel, type RecordStep } from "./morphology.ts"

// İki yanı bilinen çevre, ünlünün bulunduğu tek yan ve öteki yan.
// Düşük destekli bir çevrede üretken ünlü sınıfına geri dönülür.
const fixed: Record<string, string> = {
  c: "d͡ʒ",
  ç: "t͡ʃ",
  ı: "ɯ",
  ö: "ø",
  r: "ɾ",
  ü: "y",
  y: "j",
  j: "ʒ",
  ş: "ʃ",
  â: "aː",
  î: "iː",
  û: "uː",
}
export function wiki(w: string, log: RecordStep) {
  const out: string[] = []
  let lastV = ""
  for (let i = 0; i < w.length; i++) {
    const c = w[i],
      left = w[i - 1] || "#",
      right = w[i + 1] || "#"
    if (vowel(c)) lastV = c
    if (!"kglenğ".includes(c)) {
      out.push(fixed[c] ?? c)
      continue
    }
    const l = left + c + "*",
      r = "*" + c + right
    const key = [
      left + c + right,
      ...(vowel(left) && !vowel(right) ? [l, r] : [r, l]),
      "*" + c + "*",
    ].find((k) => contexts[k])
    const near = vowel(right) ? right : vowel(left) ? left : lastV
    const f = front(near) || near === "â" || near === "û"
    const fallback: Record<string, string> = {
      k: f ? "c" : "k",
      g: f ? "ɟ" : "ɡ",
      l: f ? "l" : "ɫ",
      n: "n",
      e: "e",
      ğ: "",
    }
    let x = key ? contexts[key][0] : fallback[c]
    if (c === "ğ" && vowel(left)) {
      // Bir ünsüzün önünde ve sonda süre. Eş ünlüde tek uzun çekirdek.
      if (!vowel(right) || (left === right && left !== "e")) {
        if (!out.at(-1)?.endsWith("ː")) out.push("ː")
        if (left === right) i++
        x = ""
        log("WP.duration", left + c + right, left + "ː")
      }
    }
    if (key) log("WP." + key + " " + contexts[key][1] + "/" + contexts[key][2], c, x)
    else log("WP.vowel-context", c, x)
    out.push(x)
  }
  return out.join("")
}
