import { readFileSync } from "node:fs"
import { strict as assert } from "node:assert"
import { transcribe } from "../../lib/turkish-to-ipa.ts"

const words = new Set(readFileSync(0, "utf8").trim().split(/\r?\n/).filter(Boolean))
let checks = 0
for (const word of words) {
  for (const detail of ["narrow", "broad", "traditional"] as const) {
    const x = transcribe(word, { detail })
    assert.equal(x, transcribe(word.normalize("NFD"), { detail }), word)
    assert(x && !/[�]|undefined|NaN|\+|ːː|ˑː|ːˑ/.test(x), word + " " + x)
    if (detail === "narrow") assert(x.startsWith("[") && x.endsWith("]"), word)
    if (detail === "broad") assert(/^\/[^ʰɫŋɱʋ∙ˈɼɣʏɪɛʊɔ]+\/$/u.test(x), word + " " + x)
    if (detail === "traditional") assert(!/[\[\]\/]/.test(x), word)
    checks++
  }
}
console.log(words.size, "girdi", checks, "mod × girdi kontrolü")
