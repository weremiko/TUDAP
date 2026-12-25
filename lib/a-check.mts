import { turkishToIPA as run } from "./turkish-to-ipa.ts"

const cases = {
  kapı: "ɑ",
  abla: "ɑɑ",
  soba: "ɑ",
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

for (const [word, target] of Object.entries(cases)) {
  const got = run(word, { broad: false }).replace(/[^aɑ]/gu, "")
  if (got !== target) {
    console.error(word, target, got)
    process.exitCode = 1
  }
}
