import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Gauge,
  Link2,
  MousePointerClick,
  TrendingUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"

interface TopUrlMetric {
  _id?: string
  shortUrl: string
  originalUrl: string
  clicks: number
}

interface DailyClickMetric {
  date: string
  clicks: number
}

interface AnalyticsApiResponse {
  status?: boolean
  plan?: {
    id: string
    name: string
    monthlyUrlLimit: number | null
  }
  quota?: {
    cycle: string
    used: number
    limit: number | null
    remaining: number | null
  }
  analytics?: {
    totalUrls: number
    totalClicks: number
    topUrls: TopUrlMetric[]
    dailyClicks: DailyClickMetric[]
  }
}

function getFullShortUrl(shortCode: string): string {
  const backendOrigin = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(
    /\/api\/?$/,
    ""
  )
  return `${backendOrigin}/${shortCode.replace(/^\/+/, "")}`
}

export function Analytics() {
  const [data, setData] = useState<AnalyticsApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function fetchAnalytics() {
      setLoading(true)
      setError(null)
      try {
        const res = await api.get<AnalyticsApiResponse>("/url/analytics")
        if (active) {
          setData(res.data)
        }
      } catch {
        if (active) {
          setError("Could not load analytics data.")
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchAnalytics()
    return () => {
      active = false
    }
  }, [])

  const planName = data?.plan?.name ?? "Free"
  const used = data?.quota?.used ?? 0
  const limit = data?.quota?.limit ?? null
  const remaining = data?.quota?.remaining ?? null
  const totalUrls = data?.analytics?.totalUrls ?? 0
  const totalClicks = data?.analytics?.totalClicks ?? 0
  const topUrls = data?.analytics?.topUrls ?? []
  const dailyClicks = data?.analytics?.dailyClicks ?? []

  const usagePercent =
    limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
  const maxDailyClicks = Math.max(1, ...dailyClicks.map((d) => d.clicks))

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-4">
      <div className="flex flex-col justify-between gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-sm font-medium text-primary">Analytics & Usage</p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Link Performance</h1>
          <p className="text-sm text-muted-foreground">
            Monitor monthly quota usage, total traffic, and top-performing short links.
          </p>
        </div>

       <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5">
                <Link to="/link-board" className="inline-flex items-center gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Link Board</span>
                </Link>
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
                <Link to="/links" className="inline-flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5" />
                <span>All Links</span>
                </Link>
            </Button>
            </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border/60 bg-card p-10 text-center text-sm text-muted-foreground">
          Loading analytics...
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Current Plan</span>
                <Gauge className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">{planName}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Cycle: {data?.quota?.cycle ?? "Current"}
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Monthly Quota</span>
                <TrendingUp className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {limit === null ? `${used} / ∞` : `${used} / ${limit}`}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {remaining === null ? "Unlimited links remaining" : `${remaining} remaining`}
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total Links Created</span>
                <Link2 className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">{totalUrls}</p>
              <p className="mt-1 text-xs text-muted-foreground">All-time owned URLs</p>
            </div>

            <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total Clicks</span>
                <MousePointerClick className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">{totalClicks}</p>
              <p className="mt-1 text-xs text-muted-foreground">Across all your short links</p>
            </div>
          </div>

          {/* Monthly Quota Progress Bar */}
          {limit !== null && (
            <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">Monthly URL Generation Usage</span>
                <span className="text-muted-foreground">{usagePercent}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
              {usagePercent >= 90 && (
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-destructive">
                    You are close to or at your monthly generation cap.
                  </span>
                  <Link to="/pricing" className="font-medium text-primary hover:underline">
                    Upgrade Plan
                  </Link>
                </div>
              )}
            </section>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Last 7 Days Clicks */}
            <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">Daily Clicks (Last 7 Days)</h2>
              </div>

              {dailyClicks.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No clicks recorded in the last 7 days.
                </p>
              ) : (
                <div className="space-y-3">
                  {dailyClicks.map((day) => {
                    const pct = Math.max(6, Math.round((day.clicks / maxDailyClicks) * 100))
                    return (
                      <div key={day.date} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">{day.date}</span>
                          <span className="text-muted-foreground">{day.clicks} clicks</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Top Performing Links */}
            <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <h2 className="text-base font-semibold text-foreground">Top Performing Links</h2>
                </div>
                <Link to="/links" className="text-xs font-medium text-primary hover:underline">
                  See all
                </Link>
              </div>

              {topUrls.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No link click data yet.
                </p>
              ) : (
                <div className="divide-y divide-border/60">
                  {topUrls.map((link) => {
                    const fullUrl = getFullShortUrl(link.shortUrl)
                    return (
                      <div
                        key={link._id ?? link.shortUrl}
                        className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                          >
                            <span className="truncate">{fullUrl}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                          <p className="truncate text-xs text-muted-foreground">
                            {link.originalUrl}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground">
                          {link.clicks} {link.clicks === 1 ? "click" : "clicks"}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}