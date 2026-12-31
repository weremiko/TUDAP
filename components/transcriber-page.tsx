"use client"

import { useState, useEffect, useRef } from "react"
import { ArrowRight, ChevronDown, Moon, Sun, Volume2, Copy, BookOpen, ChevronUp, Download, RotateCcw, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { accountUrl } from "@/lib/access-path"
import { sanitizeInput } from "@/lib/sanitize"
import { useLocalStorage } from "@/hooks/use-local-storage"
import { transcribe } from "@/app/actions/logs"
import { getErrorReportChallenge, saveErrorReport } from "@/app/actions/errors"
import { useSession } from "@/lib/auth-client"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { CiteThisTool } from "@/components/cite-this-tool"

const MAX_WORDS = 3

const examples = [
  {
    text: "Ankara",
    tr: ["Vurgu", "ˈ işareti tahmin edilen vurgulu heceden önce gelir. Ankara’da ilk heceye bakın."],
    en: ["Word stress", "The ˈ mark precedes the predicted stressed syllable. Look at the first syllable in Ankara."],
  },
  {
    text: "bir elma",
    linked: true,
    tr: ["Ulama", "Bağlantılı konuşmayı kapatıp açın. İki sözcüğü birleştiren ‿ işaretini izleyin."],
    en: ["Linking", "Toggle connected speech and watch the ‿ mark between the two words."],
  },
  {
    text: "gönül+ü",
    tr: ["Ünlü düşmesi", "Kök ve eki + ile ayırın. Çevriyazı adımlarında gönül+ü → gönlü değişimini izleyin."],
    en: ["Vowel loss", "Separate the stem and suffix with +. Open the steps to follow gönül+ü → gönlü."],
  },
  {
    text: "gelme",
    tr: ["Anlama göre vurgu", "Eylem adında vurgu son hecededir. “Gelme!” emri için sonucun altındaki açıklamayı okuyun."],
    en: ["Stress and meaning", "The verbal noun has final stress. See the note below the result for the negative command."],
  },
  {
    text: "ağaç",
    tr: ["Ünlü uzunluğu", "Bu sözcükte ğ’nin önceki ünlüyü nasıl uzattığını ː işaretinden görebilirsiniz."],
    en: ["Vowel length", "Here ğ lengthens the preceding vowel. Look for ː after the vowel."],
  },
  {
    text: "kedi",
    tr: ["Üç gösterimi karşılaştırın", "Aşağıdaki biçimler arasında geçiş yapın. İlk sesin [cʰ] ve /k/ ile gösterimine dikkat edin."],
    en: ["Compare three views", "Switch modes and compare the first sound in the narrow [cʰ] and broad /k/ views."],
  },
] satisfies { text: string; linked?: boolean; tr: string[]; en: string[] }[]

function countWords(text: string): number {
  return text.trim() === "" ? 0 : text.trim().split(/\s+/).length
}

// ── Reference tables ───────────────────────────────────────────────────────────
const VOWELS: [string, string, string][] = [
  ["a", "ɑ / ɑː / a / aː", "Gövdeye bağlı nitelik ve süre"],
  ["e", "ɛ / e", "Açık (tek/son hece) / kapalı (ilk hece)"],
  ["ı", "ï", "Ortadil düz dar (değişkesiz)"],
  ["i", "ɪ / i", "Kısa açık / uzun kapalı"],
  ["o", "ɔ / o", "Kısa açık / alıntı-uzun kapalı"],
  ["ö", "œ / ø", "Açık / kapalı (uzun/ğ sonrası)"],
  ["u", "ʊ / u", "Kısa açık / alıntı-uzun"],
  ["ü", "ʏ / y", "Açık / kapalı (ğ sonrası)"],
]

const CONSONANTS: [string, string, string][] = [
  ["c", "dʒ / tʃ", "Ötümlü / sonseste ötümsüz"],
  ["ç", "tʃ", "Ötümsüz postalveolar afrikat"],
  ["ğ", "ː / ˑ / j / ∅", "Ünlü dizisine bağlı süre veya kayma"],
  ["h (ön ünlü)", "ç", "Öndil ünlüsü yanında sürtünücü"],
  ["h (art ünlü)", "x", "Art damak sürtünücü — art ünlü (a,ı,o,u) yanında"],
  ["j", "ʒ", "Ötümlü postalveolar frikatif"],
  ["r", "r / ɾ / ɣ", "Baş (çok vuruşlu) / iç (tek vuruşlu) / son"],
  ["ş", "ʃ", "Ötümsüz postalveolar frikatif"],
  ["y", "j / ∙I / ː", "Önses / hece-sonu / i sonrası uzatma"],
  ["p", "pʰ / p", "Soluklu ve soluksuz değişkeler"],
  ["t", "tʰ / t", "Soluklu ve soluksuz değişkeler"],
  ["k (ön)", "cʰ / c", "Damaksıl k, önseste üflemeli / sonses"],
  ["k (arka)", "kʰ / k", "Art damaksıl k, önseste üflemeli / sonses"],
  ["l (ince)", "l", "Öndil ünlüleri yanında"],
  ["l (kalın)", "ɫ", "Artdil ünlüleri yanında"],
  ["n (k/g önü)", "ŋ", "Art damak öncesi"],
  ["n (f/v önü)", "ɱ", "Diş-dudak öncesi"],
  ["v (düz)", "v", "Düz ünlüler (a,e,ı,i) yanında"],
  ["v (arası)", "ʋ", "Yuvarlak ünlü komşuluğunda, ünlüler arasında"],
]

const LOADING_STEPS_TR = ["Veri temizleniyor…", "Algoritma çalışıyor…", "Sonuçlar derleniyor…"]

const LOADING_STEPS_EN = ["Cleaning data…", "Running algorithm…", "Compiling results…"]

const UI = {
  tr: {
    loadingSteps: LOADING_STEPS_TR,
    toolLabel: "Sesbilim Aracı",
    title: "Sesbilimsel Abece Çeviricisi",
    desc: "En fazla üç sözcük yazın. Çevriyazı siz yazarken oluşur. Aynı metni üç farklı biçimde inceleyebilirsiniz.",
    methodology:
      "Dar ve geniş çevriyazı Ergenç ve Uzun’u (2020) temel alır. Karşılaştırmalı mod WikiPron verisinden öğrenilen çevrelere göre tahmin üretir.",
    broad: "Geniş Transkripsiyon",
    refOpen: "IPA Referans",
    refClose: "Referansı Kapat",
    refTitle: "IPA Referans Tablosu",
    refSub: "Türkçe ses birimleri ve IPA değişkeleri",
    vowels: "Ünlüler",
    consonants: "Ünsüzler",
    inputLabel: "Türkçe Metin",
    wordCount: (c: number, m: number) => `${c} / ${m} sözcük`,
    wordLimit: (m: number) => `En fazla ${m} sözcük girilebilir.`,
    placeholder: "Çevirmek istediğiniz Türkçe metni buraya yazın…",
    speak: "Seslendir",
    clear: "Temizle",
    reportBtn: "Hatalı Çevriyazı Bildir",
    reportWord: "Hatalı sözcük (ör: 'kitap')…",
    reportNote: "Açıklama (isteğe bağlı)…",
    reportSend: "Gönder",
    reportCancel: "İptal",
    outputLabel: "IPA Transkripsiyon",
    download: "İndir",
    copy: "Kopyala",
    outputEmpty: "Transkripsiyon sonucu burada görünecek…",
    outputStatus: (len: number) => `${len} karakter`,
    outputIdle: "Metni yazdıkça çevriyazı güncellenir.",
    toastSession: { title: "Oturum kurtarıldı", desc: "Önceki çalışma oturumunuz kurtarıldı." },
    toastCopied: { title: "Kopyalandı", desc: "IPA transkripsiyon panoya kopyalandı." },
    toastCopyFail: { title: "Hata", desc: "Kopyalama başarısız." },
    toastAudioFail: { title: "Uyarı", desc: "Sesli okuma bu tarayıcıda desteklenmiyor." },
    toastDownloaded: { title: "İndirildi", desc: "IPA transkripsiyon dosyası kaydedildi." },
    toastLimitReached: {
      title: "Dakikalık sorgu sınırına ulaştınız",
      desc: "Bir dakika sonra tekrar deneyin.",
    },
    toastReportEmpty: { title: "Açıklama boş", desc: "Lütfen hata hakkında bilgi giriniz." },
    toastReportSent: { title: "Hata bildirimi gönderildi", desc: "Raporunuz admin paneline kaydedilmiştir." },
    downloadFilename: "ipa-transkripsiyon.txt",
  },
  en: {
    loadingSteps: LOADING_STEPS_EN,
    toolLabel: "Phonetics Tool",
    title: "Phonetic Transcription Tool",
    desc: "Type up to three Turkish words. The transcription updates as you type. Switch between three views to compare the same text.",
    methodology:
      "Narrow and broad modes follow Ergenç and Uzun (2020). Comparative mode predicts pronunciations using contexts learned from WikiPron.",
    broad: "Broad Transcription",
    refOpen: "IPA Reference",
    refClose: "Close Reference",
    refTitle: "IPA Reference Table",
    refSub: "Turkish phonemes and IPA allophones",
    vowels: "Vowels",
    consonants: "Consonants",
    inputLabel: "Turkish Text",
    wordCount: (c: number, m: number) => `${c} / ${m} words`,
    wordLimit: (m: number) => `Maximum ${m} words allowed.`,
    placeholder: "Type the Turkish text you want to transcribe here…",
    speak: "Play audio",
    clear: "Clear",
    reportBtn: "Report Error",
    reportWord: "Incorrect word (e.g. 'kitap')…",
    reportNote: "Description (optional)…",
    reportSend: "Send",
    reportCancel: "Cancel",
    outputLabel: "IPA Transcription",
    download: "Download",
    copy: "Copy",
    outputEmpty: "Transcription result will appear here…",
    outputStatus: (len: number) => `${len} characters`,
    outputIdle: "Transcription updates as you type.",
    toastSession: { title: "Session restored", desc: "Your previous session has been restored." },
    toastCopied: { title: "Copied", desc: "IPA transcription copied to clipboard." },
    toastCopyFail: { title: "Error", desc: "Copy failed." },
    toastAudioFail: { title: "Warning", desc: "Audio playback is not supported in this browser." },
    toastDownloaded: { title: "Downloaded", desc: "IPA transcription file saved." },
    toastLimitReached: { title: "Query limit reached", desc: "Please try again in a minute." },
    toastReportEmpty: { title: "Description empty", desc: "Please enter information about the error." },
    toastReportSent: {
      title: "Error report submitted",
      desc: "Your report has been saved to the admin panel.",
    },
    downloadFilename: "ipa-transcription.txt",
  },
}

const LS_INPUT = "tudap_transcriber_input"
const LS_MODE = "tudap_transcriber_mode"
const LS_DARK = "tudap_transcriber_dark"

type TranscriptionMode = "narrow" | "broad" | "traditional"

export function TranscriberPage({ lang = "tr", userId }: { lang?: "tr" | "en"; userId: string }) {
  const t = UI[lang]
  const { toast } = useToast()
  const { data: session, isPending, error: sessionError } = useSession()
  const signIn = accountUrl("sign-in", lang === "tr" ? "/cevirici" : "/en/transcriber")
  const [savedInput, setSavedInput, , inputHydrated] = useLocalStorage<string>(LS_INPUT + ":" + userId, "")
  const resultKey = LS_INPUT + ":ipa3-i-diaeresis:" + userId
  const [savedMode, setSavedMode, , modeHydrated] = useLocalStorage<TranscriptionMode>(LS_MODE, "narrow")
  const [savedDark, setSavedDark, , darkHydrated] = useLocalStorage<boolean>(LS_DARK, false)

  const [inputText, setInputText] = useState("")
  const [steps,setSteps]=useState<Array<{rule:string;before:string;after:string;word?:number}>>([])
  const [warnings,setWarnings]=useState<string[]>([])
  const [transcription, setOutputText] = useState("")
  const [showStress, setShowStress] = useState(true)
  const [transcriptionMode, setTranscriptionMode] = useState<TranscriptionMode>("narrow")
  const [connected, setConnected] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const comparison = transcriptionMode === "traditional"
  const isNarrow = transcriptionMode === "narrow"
  // Gösterim değişikliği yeni bir sunucu sorgusu oluşturmaz.
  const outputText = isNarrow && !showStress ? transcription.replace(/[ˈˌ]/gu, "") : transcription
  const visibleSteps = steps.filter((step) =>
    (showStress || !step.rule.startsWith("TUDAP.stress")) &&
    step.rule !== "TUDAP.stress.ambiguous" &&
    (step.before !== step.after || step.rule.endsWith(".stem"))
  )
  const modeHint = isNarrow
    ? lang === "tr" ? "Ergenç ve Uzun (2020) · Ses değişkeleri ve süre" : "Ergenç and Uzun (2020) · Allophones and duration"
    : comparison
      ? lang === "tr" ? "WikiPron Türkçe · Geniş kayıtlardan öğrenilen çevrelere göre IPA tahmini" : "WikiPron Turkish · IPA prediction from broad transcription contexts"
      : lang === "tr" ? "Ergenç ve Uzun (2020) · Sesbirimler ve uzunluk" : "Ergenç and Uzun (2020) · Phonemes and length"
  const broadVowels: typeof VOWELS = [
    ["a e ı i", comparison ? "a e ɯ i" : "a e ï i", ""],
    ["o ö u ü", "o ø u y", ""], ["â î û", "aː iː uː", ""],
  ]
  const broadConsonants: typeof CONSONANTS = [
    ["c ç", comparison ? "d͡ʒ t͡ʃ" : "dʒ tʃ", ""], ["j ş y", "ʒ ʃ j", ""],
    ["k g l", comparison ? "k ~ c, ɡ ~ ɟ, l ~ ɫ" : "k ɡ l", ""],
    ["h n r", comparison ? "h n ɾ" : "h n r", ""], ["ğ", "ː / j / ∅", ""],
  ]
  const [showReference, setShowReference] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [wordLimitWarning, setWordLimitWarning] = useState(false)

  // Error report state — no dialog, just direct send
  const [errorNote, setErrorNote] = useState("")
  const [errorWord, setErrorWord] = useState("")
  const [showErrorForm, setShowErrorForm] = useState(false)
  const [reportChallenge, setReportChallenge] = useState<{
    challenge: string
    question: string
    signature: string
  } | null>(null)
  const [reportAnswer, setReportAnswer] = useState("")

  const sessionRestoredRef = useRef(false)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  const revision = useRef(0)
  const guide = useRef<HTMLDetailsElement>(null)
  const modes = useRef<HTMLDivElement>(null)
  const [example, setExample] = useState<(typeof examples)[number] | null>(null)
  // Örnekler aynı motoru kullanır. Taslak ve sorgu önbelleği kullanıcıya ait kalır.
  const draft = useRef<{
    inputText: string; transcriptionMode: TranscriptionMode; connected: boolean
    showStress: boolean; transcription: string; steps: typeof steps; warnings: string[]
  } | null>(null)
  useEffect(() => {
    if (!isPending && !sessionError && session?.user?.id !== userId) window.location.replace(signIn)
  }, [isPending,sessionError, session?.user?.id, userId, signIn])
  useEffect(() => {
    const recheck = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload()
    }
    window.addEventListener("pageshow", recheck)
    return () => {
      window.removeEventListener("pageshow", recheck)
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
      revision.current++
      document.documentElement.classList.remove("dark")
    }
  }, [])
  // Restore only this account's draft. Reloading must not submit a new query.
  useEffect(() => {
    if (!inputHydrated || !modeHydrated || !darkHydrated) return
    if (sessionRestoredRef.current) return
    sessionRestoredRef.current = true

    if (savedDark) {
      setIsDark(true)
      document.documentElement.classList.add("dark")
    }
    setTranscriptionMode(savedMode)
    setInputText(savedInput)
    try {
      const last = JSON.parse(localStorage.getItem(resultKey) || "null")
      if (last?.version==="eu20.2" && last.text === savedInput && last?.mode === savedMode && typeof last.ipa === "string") {
        setConnected(savedMode === "narrow" && last.linked === true)
        setOutputText(last.ipa)
        setSteps(Array.isArray(last.steps)?last.steps:[])
        setWarnings(Array.isArray(last.warnings)?last.warnings:[])
      }
    } catch {
      /* Storage may be unavailable. */
    }
    if (savedInput.length > 0) {
      toast({ title: t.toastSession.title, description: t.toastSession.desc })
    }
  }, [inputHydrated, modeHydrated, darkHydrated]) // eslint-disable-line

  const cancelInput = () => {
    revision.current++
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    setIsProcessing(false)
    setIsTyping(false)
    setOutputText("")
    setSteps([])
    setWarnings([])
    try {
      if (!draft.current) localStorage.removeItem(resultKey)
    } catch {}
  }

  const processInput = async (raw: string, mode: TranscriptionMode, linked = mode === "narrow" && connected) => {
    if (!raw.trim()) return
    const current = ++revision.current
    setIsProcessing(true)
    setLoadingStep(0)
    try {
      const clean = await sanitizeInput(raw)
      if (!clean || current !== revision.current) return
      setLoadingStep(1)
      const result = await transcribe(clean, mode, userId, linked)
      if (current !== revision.current) return
      if (result.status === "auth") {
        window.location.replace(signIn)
        return
      }
      if (result.status === "limit") {
        toast({
          title: t.toastLimitReached.title,
          description: t.toastLimitReached.desc,
          variant: "destructive",
        })
        return
      }
      if (result.status !== "ok") throw new Error("Invalid input")
      setLoadingStep(2)
      setOutputText(result.ipa)
      setSteps(result.steps)
      setWarnings(result.warnings)
      try {
        if (!draft.current) localStorage.setItem(resultKey, JSON.stringify({version:"eu20.2", text:raw, mode, linked, ipa:result.ipa,steps:result.steps,warnings:result.warnings}))
      } catch {}
    } catch {
      if (current === revision.current)
        toast({
          title:
            lang === "tr"
              ? "Çevriyazı oluşturulamadı. Tekrar deneyin."
              : "Transcription failed. Please try again.",
          variant: "destructive",
        })
    } finally {
      if (current === revision.current) setIsProcessing(false)
    }
  }

  // Handlers
  const handleInputChange = (value: string) => {
    if (countWords(value) > MAX_WORDS) {
      setWordLimitWarning(true)
      return
    }
    setWordLimitWarning(false)
    cancelInput()
    setInputText(value)
    if (!draft.current) setSavedInput(value)

    setIsTyping(Boolean(value.trim()))
    debounceTimerRef.current = setTimeout(() => {
      setIsTyping(false)
      processInput(value, transcriptionMode)
    }, 500)
  }

  const handleModeChange = (mode: TranscriptionMode) => {
    cancelInput()
    setTranscriptionMode(mode)
    if (!draft.current) setSavedMode(mode)
    if (inputText.trim()) processInput(inputText, mode)
  }

  const changeRegister = (value: boolean) => {
    cancelInput()
    setConnected(value)
    if (inputText.trim()) processInput(inputText, "narrow", value)
  }

  const toggleDarkMode = () => {
    const next = !isDark
    setIsDark(next)
    setSavedDark(next)
    document.documentElement.classList.toggle("dark")
  }

  const focusModes = () => {
    if (guide.current) guide.current.open = false
    modes.current?.focus({ preventScroll: true })
    modes.current?.scrollIntoView({ block: "start" })
  }

  const tryExample = (item: (typeof examples)[number]) => {
    if (!draft.current) {
      draft.current = { inputText, transcriptionMode, connected, showStress, transcription, steps, warnings }
    }
    cancelInput()
    setExample(item)
    setShowReference(false)
    setWordLimitWarning(false)
    setInputText(item.text)
    setTranscriptionMode("narrow")
    setShowStress(true)
    const link = item.linked === true
    setConnected(link)
    void processInput(item.text, "narrow", link)
    focusModes()
  }

  const returnToDraft = () => {
    const previous = draft.current
    if (!previous) return
    cancelInput()
    draft.current = null
    setExample(null)
    setInputText(previous.inputText)
    setTranscriptionMode(previous.transcriptionMode)
    setShowStress(previous.showStress)
    setConnected(previous.connected)
    setSteps(previous.steps)
    setWarnings(previous.warnings)
    setOutputText(previous.transcription)
    setWordLimitWarning(false)
    focusModes()
  }

  const handleClear = () => {
    if (draft.current) return returnToDraft()
    cancelInput()
    setInputText("")
    setSavedInput("")
    setWordLimitWarning(false)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(outputText)
      toast({ title: t.toastCopied.title, description: t.toastCopied.desc })
    } catch {
      toast({ title: t.toastCopyFail.title, description: t.toastCopyFail.desc, variant: "destructive" })
    }
  }

  const handlePlayAudio = () => {
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(inputText)
      u.lang = "tr-TR"
      window.speechSynthesis.speak(u)
    } else {
      toast({ title: t.toastAudioFail.title, description: t.toastAudioFail.desc, variant: "destructive" })
    }
  }

  const handleDownload = () => {
    if (!outputText) return
    const blob = new Blob([outputText], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = t.downloadFilename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast({ title: t.toastDownloaded.title, description: t.toastDownloaded.desc })
  }

  // Direct DB save: on click, save error to admin panel
  const handleErrorReport = async () => {
    const note = errorNote.trim()
    if (!note) {
      toast({ title: t.toastReportEmpty.title, description: t.toastReportEmpty.desc, variant: "destructive" })
      return
    }
    if (!reportChallenge || !reportAnswer.trim()) {
      toast({
        title: "İnsan doğrulaması gerekli",
        description: "Lütfen matematik sorusunu yanıtlayın.",
        variant: "destructive",
      })
      return
    }

    try {
      await saveErrorReport({
        message: note,
        userEmail: session?.user?.email || "anonymous",
        url: typeof window !== "undefined" ? window.location.href : "",
        errorWord: errorWord.trim(),
        challenge: reportChallenge.challenge,
        challengeSignature: reportChallenge.signature,
        challengeAnswer: reportAnswer,
      })
    } catch (error) {
      toast({
        title: "Rapor gönderilemedi",
        description: error instanceof Error ? error.message : "Lütfen tekrar deneyin.",
        variant: "destructive",
      })
      return
    }

    setShowErrorForm(false)
    setErrorNote("")
    setErrorWord("")
    setReportAnswer("")
    setReportChallenge(null)
    toast({ title: t.toastReportSent.title, description: t.toastReportSent.desc })
  }

  return (
    <div className={`min-h-screen bg-background flex flex-col ${isDark ? "dark" : ""}`}>
      <SiteHeader />

      <main
        data-workspace="ipa"
        className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl py-10 md:py-14 flex-1"
      >
        <div className="space-y-6">
          {/* Title row */}
          <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-widest text-accent font-medium">{t.toolLabel}</p>
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground text-balance">
                {t.title}
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed max-w-xl">{t.desc}</p>
              <p className="max-w-xl border-l-2 border-primary/30 pl-3 text-xs leading-relaxed text-muted-foreground/80">
                {t.methodology}
              </p>
            </div>
            {/* Dark mode toggle isolated to transcriber */}
            <Button
              variant="ghost"
              size="icon"
              aria-label={lang === "tr" ? "Temayı değiştir" : "Switch theme"}
              onClick={toggleDarkMode}
              className="text-muted-foreground hover:text-foreground shrink-0 h-8 w-8 mt-1"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>

          {/* Reference panel */}
          {showReference && (
            <div className="rounded-lg border border-border bg-card p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="text-base font-serif font-semibold text-foreground">{t.refTitle}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{modeHint}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowReference(false)}
                  className="h-7 w-7 text-muted-foreground"
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                {[
                  { label: t.vowels, rows: isNarrow ? VOWELS : broadVowels, wClass: "w-12" },
                  { label: t.consonants, rows: isNarrow ? CONSONANTS : broadConsonants, wClass: "w-16" },
                ].map(({ label, rows, wClass }) => (
                  <div key={label}>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground mb-3">{label}</p>
                    <div className="divide-y divide-border rounded border border-border overflow-hidden">
                      {rows.map(([letter, ipa, desc]) => (
                        <div
                          key={letter}
                          className="flex items-center gap-4 px-3 py-2 bg-background hover:bg-muted/40 transition-colors"
                        >
                          <span
                            className={`font-mono text-sm font-semibold text-foreground ${wClass} shrink-0`}
                          >
                            {letter}
                          </span>
                          <span className="font-mono text-primary text-sm flex-1">{ipa}</span>
                          <span className="text-xs text-muted-foreground hidden lg:block text-right">
                            {desc}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transcription modes */}
          <div ref={modes} tabIndex={-1} className="space-y-3 scroll-mt-24 focus:outline-none">
            <details ref={guide} className="group rounded border border-border bg-card">
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-2 text-sm text-primary hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="flex flex-1 flex-wrap items-baseline gap-x-4 gap-y-0.5">
                  <strong className="font-semibold">{lang === "tr" ? "Neler yapabilirim?" : "What can I do here?"}</strong>
                  <span className="text-xs text-muted-foreground">
                    {lang === "tr" ? "Vurgu, ulama ve ses değişimlerini örneklerle deneyin" : "Try examples of stress, linking and sound changes"}
                  </span>
                </span>
                <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-t border-border">
                <p className="px-4 pt-3 pb-1 text-sm text-muted-foreground">
                  {lang === "tr"
                    ? "Bir örnek seçin. Çevirici gerekli ayarları açar. Örnekten çıkınca kendi metninize ve ayarlarınıza dönersiniz."
                    : "Choose an example to load its settings. Exit the example to restore your own text and settings."}
                </p>
                <div className="grid gap-x-6 px-4 pb-3 sm:grid-cols-2">
                  {examples.map(item => (
                    <button key={item.text} type="button" onClick={() => tryExample(item)}
                      aria-label={lang === "tr" ? item.tr[0] + " · " + item.text + " örneğini dene" : item.en[0] + " · Try " + item.text}
                      disabled={!inputHydrated || !modeHydrated || !darkHydrated || showErrorForm || isProcessing || isTyping}
                      className="flex min-w-0 items-center justify-between gap-3 border-b border-border py-3 text-left text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
                      <span className="font-medium">{item[lang][0]}</span>
                      <span lang="tr" className="inline-flex shrink-0 items-center gap-2 text-primary">
                        {item.text}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                </div>
                {showErrorForm && <p role="status" className="px-4 pb-3 text-sm">{lang === "tr" ? "Örnekleri denemek için önce hata bildirimini kapatın." : "Close the error report to try an example."}</p>}
                <div className="grid gap-4 px-4 pb-4 text-xs leading-relaxed text-muted-foreground sm:grid-cols-3">
                  <p><strong className="block text-foreground">{lang === "tr" ? "Hangi biçimi seçmeliyim?" : "Which mode?"}</strong>
                    {lang === "tr" ? "Ses ayrıntıları ve vurgu için dar [ ], sesbirimler için geniş / / gösterimi seçin. Üçüncü biçim WikiPron verisine dayalı bir tahmindir." : "Choose narrow [ ] for sound detail and stress, broad / / for phonemes, or the third mode for a WikiPron-based prediction."}</p>
                  <p><strong className="block text-foreground">{lang === "tr" ? "İşaretler ne anlama geliyor?" : "What do the symbols mean?"}</strong>
                    {lang === "tr" ? "IPA Referans tablosunu açın. Sonucun altındaki çevriyazı adımlarında ses değişimlerini ve varsa kaynak sayfalarını inceleyin." : "Open IPA Reference for symbols. Expand the steps below a result to see sound changes and available page references."}</p>
                  <p><strong className="block text-foreground">{lang === "tr" ? "Sonucu nasıl kullanırım?" : "How can I use the result?"}</strong>
                    {lang === "tr" ? "IPA çıktısını kopyalayın veya .txt olarak indirin. Seslendir, Türkçe metni tarayıcınızın sesiyle okur. Kaynak göstermek için Akademik Atıf’ı açın." : "Copy the IPA or download a .txt file. Audio reads the Turkish input with your browser’s voice. Open the citation tool to cite TÜDAP."}</p>
                </div>
              </div>
            </details>
            {example && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-primary bg-muted/40 px-4 py-3 text-sm">
                <p role="status" className="min-w-0 flex-1 basis-64">
                  <strong className="mr-2 text-primary">{example[lang][0]}</strong>{example[lang][1]}
                </p>
                <button type="button" onClick={returnToDraft} disabled={showErrorForm} className="disabled:opacity-50 min-h-9 text-sm font-medium text-primary underline underline-offset-4">
                  {showErrorForm
                    ? (lang === "tr" ? "Önce hata bildirimini kapatın" : "Close the error report first")
                    : (lang === "tr" ? "Kendi metnime dön" : "Return to my text")}
                </button>
              </div>
            )}
            <div
              className="grid grid-cols-1 sm:grid-cols-3 gap-2"
              role="group"
              aria-label={lang === "tr" ? "Transkripsiyon biçimi" : "Transcription mode"}
            >
              {(
                [
                  ["narrow", lang === "en" ? "Modern acoustic phonetics" : "Modern Akustik Fonetik", "[ … ]"],
                  [
                    "broad",
                    lang === "en" ? "Broad phonemic transcription" : "Geniş Fonemik Çevriyazı",
                    "/ … /",
                  ],
                  [
                    "traditional",
                    lang === "en" ? "Traditional / comparative" : "Geleneksel / Karşılaştırmalı",
                    "IPA",
                  ],
                ] as const
              ).map(([mode, label, notation]) => (
                <button
                  key={mode}
                  type="button"
                  data-ipa-mode
                  aria-pressed={transcriptionMode === mode}
                  onClick={() => handleModeChange(mode)}
                  className={`min-h-16 rounded-lg border px-3 py-2 text-left transition-colors ${
                    transcriptionMode === mode
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  <span className="block text-xs font-medium leading-snug">{label}</span>
                  <span className="mt-1 block font-mono text-xs opacity-70">{notation}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>{modeHint}</span>
              {isNarrow && (
                <div className="flex flex-wrap items-center gap-4 text-foreground">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={showStress} onChange={(e) => setShowStress(e.target.checked)} />
                    {lang === "tr" ? "Vurguyu göster" : "Show stress"}
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={connected} onChange={(e) => changeRegister(e.target.checked)} />
                    {lang === "tr" ? "Bağlantılı konuşma" : "Connected speech"}
                  </label>
                </div>
              )}
              {comparison && (
                <span>
                  <a href="https://github.com/CUNY-CL/wikipron/tree/d282e848a211ea31cfd730f0ced8bc8cdab9e83d/data/scrape/tsv" className="underline">WikiPron</a>
                  {" · Wiktionary · "}
                  <a href="https://creativecommons.org/licenses/by-sa/4.0/" className="underline">CC BY-SA 4.0</a>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={showReference}
                aria-label={showReference ? t.refClose : t.refOpen}
                onClick={() => setShowReference(!showReference)}
                className="text-muted-foreground hover:text-foreground gap-1.5 text-xs"
              >
                <BookOpen className="h-4 w-4" />
                <span>{showReference ? t.refClose : t.refOpen}</span>
              </Button>
              <CiteThisTool />
            </div>
          </div>

          {/* Editor grid */}
          <div className="ipa-panes grid lg:grid-cols-2 gap-4">
            {/* Input panel */}
            <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col shadow-sm">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/20">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">{t.inputLabel}</span>
                <span
                  className={`text-xs tabular-nums font-medium ${
                    wordLimitWarning || countWords(inputText) >= MAX_WORDS
                      ? "text-destructive"
                      : "text-muted-foreground"
                  }`}
                >
                  {t.wordCount(countWords(inputText), MAX_WORDS)}
                </span>
              </div>

              {wordLimitWarning && (
                <div className="flex items-center gap-2 px-4 py-2 bg-destructive/8 border-b border-destructive/15 text-destructive text-xs">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {t.wordLimit(MAX_WORDS)}
                </div>
              )}

              <Textarea
                readOnly={!!example}
                aria-label={t.inputLabel}
                placeholder={t.placeholder}
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                className="flex-1 min-h-[235px] resize-none border-0 rounded-none focus-visible:ring-0 font-sans text-sm leading-relaxed bg-transparent"
              />

              <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-t border-border bg-muted/10">
                <Button
                  onClick={handlePlayAudio}
                  disabled={!inputText.trim()}
                  variant="outline"
                  size="sm"
                  className="bg-transparent text-xs"
                >
                  <Volume2 className="h-3.5 w-3.5 mr-1.5" />
                  {t.speak}
                </Button>
                <Button
                  onClick={handleClear}
                  disabled={(!inputText && !outputText) || (!!example && showErrorForm)}
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground"
                >
                  <RotateCcw className="h-3 w-3 mr-1.5" />
                  {example ? (lang === "tr" ? "Örnekten çık" : "Exit example") : t.clear}
                </Button>

                {/* Error report — inline form toggle */}
                <div className="ml-auto max-w-full flex items-center gap-2">
                  {!showErrorForm ? (
                    <Button
                      onClick={async () => {
                        setShowErrorForm(true)
                        setReportChallenge(await getErrorReportChallenge())
                      }}
                      disabled={!outputText}
                      variant="ghost"
                      size="sm"
                      className="text-xs text-destructive/70 hover:text-destructive hover:bg-destructive/10"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
                      {t.reportBtn}
                    </Button>
                  ) : (
                    <div className="flex flex-col gap-2 w-72 max-w-full">
                      <input
                        autoFocus
                        type="text"
                        value={errorWord}
                        onChange={(e) => setErrorWord(e.target.value)}
                        placeholder={t.reportWord}
                        className="h-7 text-xs px-2 rounded border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {reportChallenge?.question ?? "Soru yükleniyor..."}
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={reportAnswer}
                          onChange={(e) => setReportAnswer(e.target.value)}
                          placeholder="Cevap"
                          aria-label="Matematik sorusunun cevabı"
                          className="h-7 w-20 text-xs px-2 rounded border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <input
                        type="text"
                        value={errorNote}
                        onChange={(e) => setErrorNote(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleErrorReport()
                          if (e.key === "Escape") {
                            setShowErrorForm(false)
                            setErrorNote("")
                            setErrorWord("")
                          }
                        }}
                        placeholder={t.reportNote}
                        className="h-7 text-xs px-2 rounded border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <div className="flex items-center gap-2">
                        <Button onClick={handleErrorReport} size="sm" className="h-7 text-xs flex-1">
                          {t.reportSend}
                        </Button>
                        <Button
                          onClick={() => {
                            setShowErrorForm(false)
                            setErrorNote("")
                            setErrorWord("")
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-muted-foreground"
                        >
                          {t.reportCancel}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Output panel */}
            <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col shadow-sm">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/20">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">{t.outputLabel}</span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDownload}
                    disabled={!outputText || isProcessing}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground px-2"
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    {t.download}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopy}
                    disabled={!outputText || isProcessing}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground px-2"
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    {t.copy}
                  </Button>
                </div>
              </div>

              <div
                className="flex-1 min-h-[235px] p-4 text-sm leading-loose whitespace-pre-wrap break-words text-foreground [font-variant-numeric:tabular-nums] [letter-spacing:0.01em] [font-feature-settings:'kern'_0]"
                style={{ fontFamily: '"Doulos SIL", "Charis SIL", "Noto Serif", "Noto Sans", serif' }}
              >
                {isProcessing ? (
                  <div className="flex flex-col gap-3 pt-2">
                    {t.loadingSteps.map((step, idx) => (
                      <div
                        key={step}
                        className={`flex items-center gap-2 text-sm transition-opacity duration-300 ${idx <= loadingStep ? "opacity-100" : "opacity-30"}`}
                      >
                        {idx < loadingStep ? (
                          <span className="text-primary font-bold text-xs">✓</span>
                        ) : idx === loadingStep ? (
                          <span className="inline-block h-3 w-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                        ) : (
                          <span className="inline-block h-3 w-3 rounded-full border border-border" />
                        )}
                        <span
                          className={`text-sm ${idx === loadingStep ? "text-foreground" : "text-muted-foreground font-sans"}`}
                        >
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : outputText ? (
                  outputText
                ) : (
                  <span className="text-muted-foreground/60 italic font-sans text-sm">{t.outputEmpty}</span>
                )}
              </div>

              {!isProcessing && outputText && !comparison && (
                <>
                  {warnings.length > 0 && (
                    <p role="status" className="px-4 pb-3 text-xs text-muted-foreground break-words">
                      {lang === "tr" ? "İnceleme gerekli" : "Review required"} · {warnings.join(" · ")}
                    </p>
                  )}
                  {isNarrow && showStress && steps.filter(d => d.rule === "TUDAP.stress.ambiguous").map((d, i) => (
                    <p key={i} className="px-4 pb-3 text-xs text-muted-foreground">
                      <strong>{d.before}</strong> · {lang === "tr"
                        ? `Eylem adı okuması gösteriliyor. Olumsuz emir için vurgu ${d.after}. hecededir.`
                        : `The verbal noun reading is shown. For a negative command, stress syllable ${d.after}.`}
                    </p>
                  ))}
                  {visibleSteps.length > 0 && (
                    <details className="border-t border-border px-4 py-3 text-sm">
                      <summary className="cursor-pointer font-medium text-foreground">
                        {lang === "tr" ? "Çevriyazı adımları" : "Transcription steps"}
                      </summary>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {lang === "tr" ? "EU kodları Ergenç ve Uzun (2020) sayfalarını gösterir." : "EU codes refer to pages in Ergenç and Uzun (2020)."}
                        {isNarrow && showStress && (lang === "tr" ? " Birincil vurgu TÜDAP tahminidir." : " Primary stress is estimated by TÜDAP.")}
                      </p>
                      <ol className="max-h-64 overflow-auto mt-3 divide-y divide-border">
                        {visibleSteps.map((d, i) => (
                          <li className="py-2 flex flex-wrap items-baseline justify-between gap-2 break-words" key={i}>
                            <span className="min-w-0">
                              {d.before} → {d.rule === "TUDAP.stress"
                                ? (lang === "tr" ? `${d.after}. hecede vurgu` : `Stress on syllable ${d.after}`)
                                : d.after}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {d.word ? d.word + " · " : ""}{d.rule}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </>
              )}
              <div className="px-4 py-3 border-t border-border bg-muted/10">
                <p className="text-xs text-muted-foreground">
                  {isProcessing
                    ? t.loadingSteps[loadingStep]
                    : outputText
                      ? t.outputStatus(outputText.length) +
                        " · " +
                        (lang === "tr"
                          ? {
                              narrow: connected ? "Dar · Bağlantılı konuşma" : "Dar çevriyazı",
                              broad: "Geniş fonemik çevriyazı",
                              traditional: "Geleneksel / karşılaştırmalı",
                            }
                          : {
                              narrow: connected ? "Narrow · Connected" : "Narrow transcription",
                              broad: "Broad phonemic transcription",
                              traditional: "Traditional / comparative",
                            })[transcriptionMode]
                      : t.outputIdle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
      <Toaster />
    </div>
  )
}
