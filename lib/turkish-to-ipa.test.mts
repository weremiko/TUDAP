import assert from "node:assert/strict"
import test from "node:test"
import { transcribe, turkishToIPA } from "./turkish-to-ipa.ts"

const narrowNoStress = {
  broad: false,
  rules: { allophones: true, assimilation: true, aspiration: true, stress: false },
} as const

const qualityCases = {
  kapı: "ɑ",
  abla: "ɑɑ",
  soba: "ɑ",
  katip: "a",
  hatip: "a",
  sahip: "a",
  tarif: "a",
  katı: "ɑ",
  cila: "a",
  kağıt: "a",
  reklam: "a",
  alaka: "ɑaɑ",
  hakim: "ɑ",
  lamba: "aɑ",
  lav: "a",
  kalın: "ɑ",
  ağıt: "ɑ",
}

test("K001-K004 /a/ quality sites", () => {
  for (const [word, target] of Object.entries(qualityCases)) {
    const got = turkishToIPA(word, narrowNoStress).replace(/[^aɑ]/gu, "")
    assert.equal(got, target, word)
  }
})

test("C01-C02 transcribe compatibility and trace", () => {
  const legacy = turkishToIPA("alaka", { broad: false })
  assert.equal(transcribe("alaka"), legacy)
  const trace = transcribe("alaka", { trace: true })
  assert.equal(trace.output, legacy)
  assert.equal(trace.detail, "narrow")
  assert.equal(trace.register, "citation")
})

test("katip keeps velar k with front a", () => {
  assert.equal(turkishToIPA("katip", { broad: false }), "[kʰaˈtʰɪp]")
  assert.equal(turkishToIPA("kağıt", { broad: false }), "[cʰaɨt]")
})

test("K005 exact hane compounds", () => {
  assert.equal(turkishToIPA("pastahane", narrowNoStress), "[pʰɑstɑːnɛ]")
  assert.equal(turkishToIPA("pastane", narrowNoStress), "[pʰɑstɑːnɛ]")
  assert.equal(turkishToIPA("postahane", narrowNoStress), "[pʰɔstɑːnɛ]")
  assert.equal(turkishToIPA("postane", narrowNoStress), "[pʰɔstɑːnɛ]")
  assert.equal(turkishToIPA("hane", narrowNoStress), "[xɑnɛ]")
})

test("K019-K024 soft-ğ timing", () => {
  assert.equal(turkishToIPA("ağaç", narrowNoStress), "[ɑːtʃ]")
  assert.equal(turkishToIPA("iğne", narrowNoStress), "[iˑnɛ]")
  assert.equal(turkishToIPA("doğru", narrowNoStress), "[doˑɼʊ]")
  assert.equal(turkishToIPA("ağrı", narrowNoStress), "[ɑːɼɨ]")
  assert.equal(turkishToIPA("ağıt", narrowNoStress), "[ɑɨt]")
  assert.equal(turkishToIPA("doğa", narrowNoStress), "[dɔɑ]")
})

test("K011-K012 long e and offglide stress", () => {
  assert.equal(turkishToIPA("memur", narrowNoStress), "[meˑmʊɣ]")
  assert.equal(turkishToIPA("temin", narrowNoStress), "[tʰeˑmɪn]")
  assert.equal(turkishToIPA("eylem", { broad: false }), "[ɛ∙Iˈlɛm]")
})

test("K013-K018 textbook vowel inventory", () => {
  assert.equal(turkishToIPA("lider", narrowNoStress), "[liˑdɛɣ]")
  assert.equal(turkishToIPA("kılıç", narrowNoStress), "[kʰɨɫɨtʃ]")
  assert.equal(turkishToIPA("lokum", narrowNoStress), "[lɔkʰʊm]")
  assert.equal(turkishToIPA("ülke", narrowNoStress), "[ʏlcɛ]")
})

test("legacy profile retains legacy glyphs", () => {
  const legacy = { ...narrowNoStress, profile: "legacy" } as const
  assert.equal(turkishToIPA("kılıç", legacy), "[kʰϊɫϊtʃ]")
  assert.equal(turkishToIPA("iğne", legacy), "[iːnɛ]")
})
