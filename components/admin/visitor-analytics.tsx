"use client"

import { useState, useTransition } from "react"
import {
  Activity,
  BarChart3,
  Clock3,
  Eye,
  History,
  RefreshCw,
  Users,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { getVisitorAnalytics, type VisitorAnalytics as VisitorAnalyticsData } from "@/app/actions/analytics"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const PERIODS = [7, 30, 90] as const
const NUMBER_FORMAT = new Intl.NumberFormat("tr-TR")
const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", timeZone: "UTC" })
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
})

function formatNumber(value: number) {
  return NUMBER_FORMAT.format(value)
}

function formatDay(day: string) {
  return DATE_FORMAT.format(new Date(`${day}T00:00:00Z`))
}

function formatPeriodDate(day: string | null) {
  if (!day) return "tarih belirtilmedi"
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`))
}

function describeChange(value: number | null) {
  if (value === null) return "Önceki dönemde veri yok"
  if (value === 0) return "Önceki dönemle aynı"
  return `Önceki döneme göre ${value > 0 ? "+" : ""}${value}%`
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: typeof Eye
}) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <p className="font-mono text-3xl font-bold text-foreground">{value}</p>
      <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
    </Card>
  )
}

function Breakdown({
  title,
  rows,
}: {
  title: string
  rows: Array<{ name: string; visits: number }>
}) {
  const maximum = Math.max(...rows.map((row) => row.visits), 1)

  return (
    <Card className="p-5">
      <h2 className="mb-5 font-serif text-lg font-semibold text-foreground">{title}</h2>
      {rows.length ? (
        <div className="space-y-4">
          {rows.map((row) => (
            <div key={row.name}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-foreground">{row.name}</span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatNumber(row.visits)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(3, (row.visits / maximum) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-5 text-sm text-muted-foreground">Bu dönemde henüz veri yok.</p>
      )}
    </Card>
  )
}

export function VisitorAnalytics({ initialData }: { initialData: VisitorAnalyticsData }) {
  const [data, setData] = useState(initialData)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const loadPeriod = (days: number) => {
    startTransition(async () => {
      try {
        setError(null)
        setData(await getVisitorAnalytics(days))
      } catch {
        setError("İstatistikler yüklenemedi. Lütfen tekrar deneyin.")
      }
    })
  }

  const topReferrers = data.referrers.map((referrer) => ({
    name: referrer.name,
    visits: referrer.visits,
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <BarChart3 className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-widest">Site analizi</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-foreground">Ziyaretçi İstatistikleri</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Onay veren ziyaretçilerin anonim kullanım ölçümleri · Son {data.days} gün
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-border p-1" aria-label="İstatistik dönemi">
            {PERIODS.map((days) => (
              <Button
                key={days}
                variant="ghost"
                size="sm"
                aria-pressed={data.days === days}
                className={cn("h-8 px-3", data.days === days && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground")}
                onClick={() => loadPeriod(days)}
                disabled={isPending}
              >
                {days} gün
              </Button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => loadPeriod(data.days)} disabled={isPending}>
            <RefreshCw className={cn("mr-2 h-4 w-4", isPending && "animate-spin")} />
            Yenile
          </Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {data.days === 30 && data.reportedMonthlyVisitors !== null && (
        <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          {data.reportedMonthlyVisitorsNote} Tahmini dağılım dönemi: {formatPeriodDate(data.reportedMonthlyPeriodStart)} – {formatPeriodDate(data.reportedMonthlyPeriodEnd)}. Bu seri gerçek ölçümlerden ayrıdır.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Sayfa görüntüleme" value={formatNumber(data.pageViews)} detail={describeChange(data.pageViewsChange)} icon={Eye} />
        <StatCard label="Tekil ziyaretçi" value={formatNumber(data.uniqueVisitors)} detail={describeChange(data.uniqueVisitorsChange)} icon={Users} />
        {data.days === 30 && data.reportedMonthlyVisitors !== null && (
          <StatCard
            label="Geçmiş 30 gün (bildirilen)"
            value={formatNumber(data.reportedMonthlyVisitors)}
            detail="Geriye dönük paylaşılan toplam; ham günlük kayıt değil"
            icon={History}
          />
        )}
        <StatCard label="Oturum" value={formatNumber(data.sessions)} detail="Seçilen dönemdeki ziyaret oturumları" icon={Activity} />
        <StatCard label="Sayfa / oturum" value={data.pagesPerSession.toLocaleString("tr-TR")} detail="Oturum başına ortalama sayfa" icon={BarChart3} />
        <StatCard label="Son 30 dk aktif" value={formatNumber(data.activeVisitors)} detail="Yakın zamanda sayfa görüntüleyen oturumlar" icon={Clock3} />
      </div>

      <Card className="p-5">
        <div className="mb-4">
          <h2 className="font-serif text-lg font-semibold text-foreground">Zaman içindeki trafik</h2>
          <p className="text-xs text-muted-foreground">Günlük sayfa görüntüleme ve tekil ziyaretçiler</p>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.timeline} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="pageViewsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="day" tickFormatter={formatDay} minTickGap={24} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip
                labelFormatter={(label) => new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${label}T00:00:00Z`))}
                formatter={(value, name) => [
                  formatNumber(Number(value)),
                  name === "pageViews" ? "Görüntüleme" : name === "reportedUniqueVisitors" ? "Tahmini ziyaretçi" : "Ölçülen tekil ziyaretçi",
                ]}
                contentStyle={{ borderRadius: 10, borderColor: "var(--border)", background: "var(--card)" }}
              />
              <Area type="monotone" dataKey="pageViews" name="pageViews" stroke="var(--primary)" strokeWidth={2} fill="url(#pageViewsFill)" />
              <Area type="monotone" dataKey="uniqueVisitors" name="uniqueVisitors" stroke="var(--chart-3)" strokeWidth={2} fill="transparent" />
              <Area type="monotone" dataKey="reportedUniqueVisitors" name="reportedUniqueVisitors" stroke="var(--chart-5)" strokeWidth={2} strokeDasharray="6 4" fill="transparent" connectNulls={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex justify-center gap-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-primary" />Görüntüleme</span>
          <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[var(--chart-3)]" />Ölçülen tekil ziyaretçi</span>
          <span className="flex items-center gap-2"><i className="h-0 w-4 border-t-2 border-dashed border-[var(--chart-5)]" />Tahmini dağılım</span>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-1 font-serif text-lg font-semibold text-foreground">En çok ziyaret edilen sayfalar</h2>
          <p className="mb-5 text-xs text-muted-foreground">Sayfa görüntüleme ve tekil ziyaretçi sayısı</p>
          {data.pages.length ? (
            <div className="space-y-3">
              {data.pages.map((page, index) => (
                <div key={page.name} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                  <span className="font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground" title={page.name}>{page.name}</p>
                    <p className="text-xs text-muted-foreground">{formatNumber(page.uniqueVisitors)} tekil ziyaretçi</p>
                  </div>
                  <span className="font-mono text-sm text-foreground">{formatNumber(page.pageViews)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-5 text-sm text-muted-foreground">Bu dönemde henüz sayfa görüntülemesi yok.</p>
          )}
        </Card>
        <Breakdown title="Ziyaret kaynakları" rows={topReferrers} />
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Breakdown title="Cihaz türü" rows={data.devices} />
        <Breakdown title="Tarayıcılar" rows={data.browsers} />
        <Breakdown title="İşletim sistemleri" rows={data.operatingSystems} />
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <h2 className="font-serif text-lg font-semibold text-foreground">Son sayfa ziyaretleri</h2>
          <p className="text-xs text-muted-foreground">Kişi veya IP bilgisi gösterilmez</p>
        </div>
        {data.recent.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Zaman</th>
                  <th className="px-5 py-3 font-medium">Sayfa</th>
                  <th className="px-5 py-3 font-medium">Kaynak</th>
                  <th className="px-5 py-3 font-medium">Cihaz</th>
                  <th className="px-5 py-3 font-medium">Tarayıcı / sistem</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((visit, index) => (
                  <tr key={`${visit.createdAt.toISOString()}-${index}`} className="border-t border-border/60">
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-muted-foreground">{DATE_TIME_FORMAT.format(new Date(visit.createdAt))}</td>
                    <td className="max-w-[220px] truncate px-5 py-3 font-medium text-foreground" title={visit.pagePath}>{visit.pagePath}</td>
                    <td className="px-5 py-3 text-muted-foreground">{visit.referrerHost ?? "Doğrudan / site içi"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{visit.deviceType}</td>
                    <td className="px-5 py-3 text-muted-foreground">{visit.browser} · {visit.operatingSystem}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-center text-sm text-muted-foreground">
            Henüz ziyaret kaydı yok. İstatistikler, ziyaretçiler çerez tercihlerinde kabul verdikten sonra oluşmaya başlar.
          </p>
        )}
      </Card>
    </div>
  )
}
