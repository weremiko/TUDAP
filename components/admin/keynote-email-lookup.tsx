"use client"

import { useState } from "react"
import { Search, UserRoundCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

type Registration = {
  firstName: string
  lastName: string
  email: string
  department: string
  institution: string
  role: string
  createdAt: string
  checkedInAt: string | null
}

export function KeynoteEmailLookup() {
  const [email, setEmail] = useState("")
  const [registration, setRegistration] = useState<Registration | null>(null)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const lookup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setRegistration(null)
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("/api/keynote/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        cache: "no-store",
      })
      const result = await response.json() as { registration?: Registration; error?: string }
      if (!response.ok || !result.registration) {
        setError(result.error || "Kayıt sorgulanamadı.")
        return
      }
      setRegistration(result.registration)
    } catch {
      setError("Kayıt sorgulanamadı. Lütfen tekrar deneyin.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="font-serif text-lg font-semibold">E-posta ile kayıt sorgula</h2>
        <p className="mt-1 text-sm text-muted-foreground">Katılımcının kayıtlı e-posta adresini girin.</p>
      </div>
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={lookup}>
        <Input
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="katilimci@ornek.com"
          aria-label="Katılımcı e-posta adresi"
        />
        <Button type="submit" disabled={isLoading || !email.trim()} className="gap-2">
          <Search className="size-4" />
          {isLoading ? "Sorgulanıyor..." : "Sorgula"}
        </Button>
      </form>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {registration && (
        <div className="rounded-md border border-border p-4" role="status">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-medium">{registration.firstName} {registration.lastName}</p>
              <p className="text-sm text-muted-foreground">{registration.email}</p>
            </div>
            <Badge className={registration.checkedInAt ? "bg-emerald-600 text-white hover:bg-emerald-600" : ""} variant={registration.checkedInAt ? "default" : "outline"}>
              {registration.checkedInAt ? "Giriş yapılmış" : "Kayıtlı · Giriş bekliyor"}
            </Badge>
          </div>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="text-muted-foreground">Kurum:</span> {registration.institution}</p>
            <p><span className="text-muted-foreground">Bölüm:</span> {registration.department}</p>
            <p><span className="text-muted-foreground">Katılımcı türü:</span> {registration.role}</p>
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <UserRoundCheck className="size-4" />
              Kayıt tarihi: {new Date(registration.createdAt).toLocaleDateString("tr-TR")}
            </p>
          </div>
        </div>
      )}
    </Card>
  )
}
