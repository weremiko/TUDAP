import type { Metadata } from "next"
import { TranscriberPage } from "@/components/transcriber-page"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Phonetic Transcription Tool — TÜDAP",
  robots: { index: false, follow: false },
  description:
    "Convert Turkish text into IPA (International Phonetic Alphabet) notation. Academic broad transcription based on Turkish phonological properties. Free online tool.",
  keywords: [
    "Turkish IPA", "Turkish phonetic transcription", "IPA converter", "Turkish phonology",
    "fonetik transkripsiyon", "TÜDAP transcriber",
  ],
  alternates: {
    canonical: "https://dilbilim.org.tr/en/transcriber",
    languages: { "tr": "https://dilbilim.org.tr/cevirici" },
  },
}

export default async function EnTranscriberPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in?callbackUrl=%2Fen%2Ftranscriber')

  return <TranscriberPage lang="en" />
}
