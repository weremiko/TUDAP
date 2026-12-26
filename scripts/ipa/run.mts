import { readFileSync } from "node:fs"
import { transcribe } from "../../lib/turkish-to-ipa.ts"
const lines = readFileSync(0, "utf8").trim().split(/\r?\n/)
for (const w of lines) {
  console.log(
    [
      w,
      transcribe(w),
      transcribe(w, { detail: "broad" }),
      transcribe(w, { detail: "traditional" }),
      transcribe(w, { register: "connected" }),
    ].join("\t"),
  )
}
