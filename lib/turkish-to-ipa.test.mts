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
  assert.equal(turkishToIPA("kağıt", { broad: false }), "[cʰaït]")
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
  assert.equal(turkishToIPA("ağrı", narrowNoStress), "[ɑːɼï]")
  assert.equal(turkishToIPA("ağıt", narrowNoStress), "[ɑït]")
  // Ergenç & Uzun (2020), s. 253. Kayan ünlünün ilk bileşeni kapalı [o].
  assert.equal(turkishToIPA("doğa", narrowNoStress), "[doɑ]")
})

test("K011-K012 long e and offglide stress", () => {
  assert.equal(turkishToIPA("memur", narrowNoStress), "[meˑmʊɣ]")
  assert.equal(turkishToIPA("temin", narrowNoStress), "[tʰeˑmɪn]")
  assert.equal(turkishToIPA("eylem", { broad: false }), "[ɛ∙Iˈlɛm]")
})

test("K013-K018 textbook vowel inventory", () => {
  assert.equal(turkishToIPA("lider", narrowNoStress), "[liˑdɛɣ]")
  assert.equal(turkishToIPA("kılıç", narrowNoStress), "[kʰïɫïtʃ]")
  assert.equal(turkishToIPA("lokum", narrowNoStress), "[lɔkʰʊm]")
  assert.equal(turkishToIPA("ülke", narrowNoStress), "[ʏlcɛ]")
})

test("legacy profile retains legacy glyphs", () => {
  const legacy = { ...narrowNoStress, profile: "legacy" } as const
  assert.equal(turkishToIPA("kılıç", legacy), "[kʰϊɫϊtʃ]")
  assert.equal(turkishToIPA("iğne", legacy), "[iːnɛ]")
})

const careful = (word: string) => transcribe(word, { rules: { stress: false } })
const broad = (word: string) => transcribe(word, { detail: "broad" })
const wiki = (word: string) => transcribe(word, { detail: "traditional" })
const connected = (word: string) => transcribe(word, { register: "connected", rules: { stress: false } })

test("Aynı girdinin üç bağımsız gösterimi", () => {
  assert.deepEqual([careful("gül"), broad("gül"), wiki("gül")], ["[ɟʏl]", "/ɡyl/", "ɟyl"])
  assert.equal(broad("kapı"), "/kapï/")
  assert.equal(wiki("kapı"), "kapɯ")
  assert.equal(wiki("çizgi").startsWith("t͡ʃ"), true)
  assert.equal(wiki("cila").startsWith("d͡ʒ"), true)
  assert.equal(broad("renk"), "/renk/")
  assert.equal(careful("renk"), "[rɛŋc]")
  assert.equal(wiki("onlar").includes("nn"), false)
  assert.equal(wiki("kahve").includes("h"), true)
})

test("Bilinen gövdelerde çekim, ünlü sırası ve süre", () => {
  for (const [stem, quality] of Object.entries({
    cila: "a",
    kağıt: "a",
    reklam: "a",
    alaka: "ɑaɑ",
    lamba: "aɑ",
    lav: "a",
    kapı: "ɑ",
    abla: "ɑɑ",
    soba: "ɑ",
    hakim: "ɑ",
    kalın: "ɑ",
    ağıt: "ɑ",
  })) {
    for (const suffix of ["+lAr", "+DA", "+DAn", "+lAr+(n)In", "+lAr+DAn", "+lAr+(I)mIz+DAn"]) {
      const vowels = careful(stem + suffix).replace(/[^ɑa]/g, "")
      assert.equal(vowels.slice(0, quality.length), quality, stem + suffix)
    }
  }
  assert.match(careful("kağıdı"), /^\[cʰaïd/)
  assert.match(careful("alakalardan"), /^\[ɑlaːk/)
  assert.match(careful("reklamlar"), /^\[reclamɫ/)
  assert.match(careful("cilalar"), /laɫɑ/)
  assert.match(careful("kâğıtta"), /^\[cʰaː/)
  assert.match(careful("rolum"), /ɫ/)
  assert.doesNotMatch(careful("kipir"), /^\[k/)
})
test("Geçerli biçimbirim zincirleri ve yüzey karşılıkları", () => {
  for (const [a, b] of Object.entries({
    "soru+(y)I": "soruyu",
    "soru+(y)A": "soruya",
    "gönül+ü": "gönlü",
    "göğüs+ü": "göğsü",
    "beyin+DAn": "beyinden",
    "ağaç+DA": "ağaçta",
    "ağaç+I": "ağacı",
    "çorap+(n)In": "çorabın",
    "ip+I": "ipi",
    "ok+un": "okun",
    "ad+lAr+DAn": "adlardan",
    "çocuk+lAr+(I)mIz+DA": "çocuklarımızda",
    "başla+yor": "başlıyor",
    "gel+yor": "geliyor",
    "söyle+yor": "söylüyor",
    "dört+ün": "dördün",
    "ufak+CIk": "ufacık",
    "genç+CIk": "gencecik",
    "hüküm+etmek": "hükmetmek",
    "kayıp+etmek": "kaybetmek",
    "kağıt+I": "kağıdı",
  })) {
    assert.equal(broad(a), broad(b), a)
    assert.equal(careful(a), careful(b), a)
    assert.equal(wiki(a), wiki(b), a)
  }
})
test("e ve kayma, tek ve çok heceli kökler", () => {
  assert.equal(careful("ben"), "[bɛn]")
  assert.equal(careful("senin"), "[senɪn]")
  assert.equal(careful("belki"), "[bɛlcɪ]")
  assert.equal(careful("eğik"), "[ejɪc]")
  assert.equal(transcribe("eğik", { gh: "offglide", rules: { stress: false } }), "[ɛ∙Iɪc]")
  assert.equal(careful("çiy"), "[tʃiː]")
  assert.match(careful("hediye"), /ɪjɛ/)
  assert.equal(careful("düğün"), "[dyːn]")
  assert.equal(careful("öğüt"), "[øʏt]")
  assert.equal(careful("köy"), "[cʰø∙I]")
  assert.match(careful("yığılmak"), /ïo̯ʊ̯/)
  assert.equal(careful("sığır"), "[sïːɣ]")
  assert.equal(careful("şiir"), "[ʃɪɪɣ]")
})
test("Ses düşmesi ve benzeşme yalnız izinli ortamda", () => {
  assert.match(careful("onlar"), /nɫ/)
  assert.match(connected("onlar"), /nn/)
  assert.match(connected("gönül+ü"), /nn/)
  assert.equal(careful("daha"), "[dɑxɑ]")
  assert.equal(connected("daha"), "[dɑː]")
  assert.equal(connected("kahve"), "[kʰɑːvɛ]")
  assert.equal(connected("pahalı"), careful("pahalı"))
  assert.match(connected("Allah’a ısmarladık"), /^\[ɑɫɑsmɑɫdïk\]$/)
  assert.match(connected("sabaha kadar"), /^\[sɑbɑː\] /)
  for (const gap of [", ", " — ", "\n", "! ", ". "])
    assert.equal(connected("sabaha" + gap + "kadar"), careful("sabaha" + gap + "kadar"))
  assert.match(connected("on bir"), /^\[ɔm\]/)
  assert.match(connected("on, bir"), /^\[ɔn\]/)
  assert.equal(connected("kapı ile"), careful("kapıyla"))
  assert.equal(connected("gelmiyor"), careful("gelmiyo"))
  assert.equal(connected("gelecek"), careful("gelicek"))
  assert.equal(connected("oyuncak"), careful("oyuncak"))
})
test("NFC, NFD, kesme işareti ve noktalama", () => {
  for (const value of ["GÜL", "İKİ", "IĞDIR", "ÇİĞ", "İzmir’de", "Öğretmen", "Ağaç", "Üzüm", "KÂĞIT"]) {
    for (const f of [careful, broad, wiki, connected]) assert.equal(f(value), f(value.normalize("NFD")))
  }
  assert.equal(careful("GÜL"), careful("gül"))
  assert.equal(broad("İzmir'den"), "/izmirden/")
  assert.equal(broad("İzmir’den"), "/izmirden/")
  assert.equal(broad("Gül,  gül!"), "/ɡyl/,  /ɡyl/!")
  assert.equal(wiki("123 — ?"), "123 — ?")
})
test("Bağlama özgü iz ve seçenekler", () => {
  const t = transcribe("günler", { variants: "alternatives", trace: true })
  assert.deepEqual(t.alternatives, [transcribe("günler", { register: "connected" })])
  assert.equal(
    transcribe("günler", { variants: "alternatives" }),
    [t.output, ...t.alternatives].join(" ~ "),
  )
  assert.equal(transcribe("günler", { detail: "traditional", register: "connected" }), wiki("günler"))
  assert.equal(
    transcribe("sabaha kadar", { register: "connected", boundaries: "preserve" }),
    transcribe("sabaha kadar"),
  )
  assert.ok(
    transcribe("göplük", { detail: "traditional", trace: true }).decisions.some((d) =>
      d.rule.startsWith("WP."),
    ),
  )
  assert.ok(transcribe("kağıdı", { trace: true }).decisions.some((d) => d.after === "kağıt"))
  assert.equal(transcribe("ev ve gül", { overrides: new Map([["ev", "[X]"]]) }).startsWith("[X] "), true)
  assert.equal(transcribe("araba", { notation: "ipa", rules: { stress: false } }), "[ɑɾɑbɑ]")
})
test("Üretken 2.048 konum, rastgele olmayan dengeli ünlü dağılımı", () => {
  let n = 0
  const conflicts: string[] = []
  for (const x of "bdfmnpsş")
    for (const z of "fmnrsştz")
      for (const v of "aeıioöuü") {
        const front = "eiöü".includes(v)
        const v2 = "ıiıiuüuü"["aeıioöuü".indexOf(v)]
        for (const [onset, target] of [
          ["k", front ? "c" : "k"],
          ["g", front ? "ɟ" : "ɡ"],
          ["h", front ? "ç" : "x"],
        ]) {
          const word = onset + v + x + v2 + z
          if (careful(word)[1] !== target) conflicts.push(word)
          n++
        }
        assert.equal(careful(x + v + "l" + v2 + z).replace(/ʰ/g, "")[3], front ? "l" : "ɫ")
        n++
      }
  assert.equal(n, 2048)
  // Bu üç dizi kip + çekim olarak da çözümlenebilir. Ham çevre
  // uyuşmazlıkları sayımda tutulur. 2045/2048, genel başarı oranı değildir.
  assert.deepEqual(conflicts, ["kipim", "kipin", "kipiz"])
  for (const w of conflicts) {
    assert.ok(
      transcribe(w, { trace: true }).decisions.some((d) => d.rule === "EU134.stem" && d.after === "kip"),
    )
  }
})

test("Türkçe ı için Latin küçük ï (U+00EF), i harfinden ayrı tutulur", () => {
  assert.equal(careful("I"), "[\u00ef]")
  assert.equal(broad("Iİ"), "/\u00efi/")
  assert.equal(wiki("Iİ"), "ɯi")
  assert.equal(transcribe("I", { notation: "ipa" }), "[\u00ef]")
  assert.equal(transcribe("ı", { overrides: new Map([["ı", "[\u0268]"]]) }), "[\u00ef]")
})
