import { useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import type { AxiosError } from "axios"
import {
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Link2,
  List,
  Mail,
  Trash2,
  User as UserIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useAuth } from "@/context/AuthContext"

interface ShortenedItem {
  id: string
  originalUrl: string
  shortUrl: string
  createdAt: string
  totalClicks?: number
}

interface QuotaInfo {
  plan: string
  usage: number
  limit: number | null
  remaining: number | null
}

interface CreateShortUrlResponse {
  status?: boolean
  error?: string
  shortUrl?: string
  shortCode?: string
  url?: string
  quota?: QuotaInfo
  data?: {
    id?: string
    _id?: string
    shortUrl?: string
    shortCode?: string
    url?: string
    originalUrl?: string
    createdAt?: string
  }
}

interface MyUrlRow {
  _id: string
  shortUrl: string
  originalUrl: string
  createdAt: string
  totalClicks?: number
}

interface MyUrlsResponse {
  data?: MyUrlRow[]
}

interface UserProfile {
  name: string
  email: string
}

interface UserDataResponse {
  user?: {
    name?: string
    email?: string
  }
  name?: string
  email?: string
}

function resolveFullShortUrl(rawOrCode: string): string {
  const raw = rawOrCode.trim()
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw
  }
  const code = raw.replace(/^\/+/, "")
  const backendOrigin = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(
    /\/api\/?$/,
    ""
  )
  return `${backendOrigin}/${code}`
}

function buildLinkBoard(payload: CreateShortUrlResponse): string {
  const raw =
    payload.shortUrl ??
    payload.url ??
    payload.data?.shortUrl ??
    payload.data?.url ??
    payload.shortCode ??
    payload.data?.shortCode ??
    ""

  if (!raw) return ""
  return resolveFullShortUrl(raw)
}

function formatTime(isoOrDate?: string): string {
  if (!isoOrDate) {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }
  const parsed = new Date(isoOrDate)
  if (Number.isNaN(parsed.getTime())) return isoOrDate
  return parsed.toLocaleDateString([], { month: "short", day: "numeric" })
}

export function LinkBoard() {
  const { user } = useAuth()

  const [profile, setProfile] = useState<UserProfile | null>(
    user ? { name: user.name, email: user.email } : null
  )
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [quota, setQuota] = useState<QuotaInfo | null>(null)
  const [originalUrl, setOriginalUrl] = useState("")
  const [shortenedLinks, setShortenedLinks] = useState<ShortenedItem[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    async function loadInitialData() {
      setProfileLoading(true)
      setProfileError(null)

      try {
        const { data } = await api.get<UserDataResponse>("/user-data")
        const rawUser = data.user ?? data
        if (active && rawUser.name && rawUser.email) {
          setProfile({ name: rawUser.name, email: rawUser.email })
        }
      } catch {
        if (active) {
          setProfileError("Could not refresh profile details from /user-data.")
        }
      } finally {
        if (active) {
          setProfileLoading(false)
        }
      }

      try {
        const { data } = await api.get<MyUrlsResponse>("/url/my?page=1&limit=10")
        if (active && Array.isArray(data.data)) {
          setShortenedLinks(
            data.data.map((row) => ({
              id: row._id,
              originalUrl: row.originalUrl,
              shortUrl: resolveFullShortUrl(row.shortUrl),
              createdAt: formatTime(row.createdAt),
              totalClicks: row.totalClicks ?? 0,
            }))
          )
        }
      } catch {
        // Non-blocking if history endpoint is empty or unreachable
      }
    }

    loadInitialData()
    return () => {
      active = false
    }
  }, [])

  async function handleShorten(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const trimmed = originalUrl.trim()
    if (!trimmed) {
      setError("Please enter a valid URL to shorten.")
      return
    }

    setIsSubmitting(true)
    try {
      const { data } = await api.post<CreateShortUrlResponse>("/url", {
        originalUrl: trimmed,
      })

      if (data.quota) {
        setQuota(data.quota)
      }

      const generatedLink = buildLinkBoard(data)
      if (!generatedLink.endsWith("/") && generatedLink.length > 0) {
        const newEntry: ShortenedItem = {
          id: data.data?.id ?? data.data?._id ?? crypto.randomUUID(),
          originalUrl: data.data?.originalUrl ?? trimmed,
          shortUrl: generatedLink,
          createdAt: formatTime(data.data?.createdAt),
          totalClicks: 0,
        }
        setShortenedLinks((prev) => [newEntry, ...prev])
        setOriginalUrl("")
      } else {
        setError("Short URL was created, but no short code or URL was returned.")
      }
    } catch (err) {
      const axiosErr = err as AxiosError<{ error?: string; quota?: QuotaInfo }>
      if (axiosErr.response?.status === 429) {
        if (axiosErr.response.data?.quota) {
          setQuota(axiosErr.response.data.quota)
        }
        setError(
          axiosErr.response.data?.error ??
            "Monthly URL generation limit reached. Upgrade your plan to create more links."
        )
      } else {
        setError(
          axiosErr.response?.data?.error ??
            "Could not shorten that URL. Check the link format or try again."
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCopy(item: ShortenedItem) {
    try {
      await navigator.clipboard.writeText(item.shortUrl)
      setCopiedId(item.id)
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000)
    } catch {
      setError("Clipboard permission denied. Copy the link manually.")
    }
  }

  function handleRemoveFromList(id: string) {
    setShortenedLinks((prev) => prev.filter((item) => item.id !== id))
  }

  const displayName = profile?.name ?? user?.name ?? "Account Member"
  const displayEmail = profile?.email ?? user?.email ?? ""

  return (
    <div className="mx-auto max-w-4xl space-y-10 py-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-sm font-medium text-primary">Link Board</p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Welcome, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Create and copy short URLs using your authenticated session.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5">
            <Link className="inline-flex items-center gap-1.5" to="/links">
              <List className="h-3.5 w-3.5" />
              <span>All Links</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Link className="inline-flex items-center gap-1.5" to="/analytics">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Analytics</span>
            </Link>
          </Button>
          <div className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-1.5 text-xs text-muted-foreground">
            <Link2 className="h-3.5 w-3.5 text-primary" />
            <span>
              {shortenedLinks.length} {shortenedLinks.length === 1 ? "link" : "links"} shown
            </span>
          </div>
        </div>
      </div>

      {/* User Account Summary Card */}
      <section className="rounded-xl border border-border/60 bg-card p-5 text-card-foreground shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <UserIcon className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">Account Details</p>
              {profileLoading && !profile ? (
                <p className="text-sm text-muted-foreground">Loading user details...</p>
              ) : (
                <>
                  <p className="text-sm font-semibold text-foreground">{displayName}</p>
                  {displayEmail && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      <span>{displayEmail}</span>
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            {quota && (
              <p className="text-xs font-medium text-foreground">
                Plan: <span className="capitalize text-primary">{quota.plan}</span> ·{" "}
                {quota.limit === null
                  ? `${quota.usage} links this month (Unlimited)`
                  : `${quota.usage} / ${quota.limit} links used`}
              </p>
            )}
            {profileError && <p className="text-xs text-destructive">{profileError}</p>}
          </div>
        </div>
      </section>

      {/* Create Short URL Card */}
      <section className="rounded-xl border border-border/60 bg-card p-6 text-card-foreground shadow-sm">
        <div className="mb-4 space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">Create a new short link</h2>
          <p className="text-sm text-muted-foreground">
            Paste a full <code className="rounded bg-muted px-1 py-0.5 text-xs">http://</code> or{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">https://</code> address below.
          </p>
        </div>

        <form onSubmit={handleShorten} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="url"
            required
            disabled={isSubmitting}
            value={originalUrl}
            onChange={(e) => setOriginalUrl(e.target.value)}
            placeholder="https://example.com/very/long/article/or/product-page"
            aria-label="Original URL"
            className="h-11 flex-1 rounded-lg border border-input bg-background px-3.5 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
          />
          <Button type="submit" size="lg" className="h-11 shrink-0 gap-2" disabled={isSubmitting}>
            <span>{isSubmitting ? "Shortening..." : "Shorten URL"}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
          >
            <span>{error}</span>
            <Link to="/pricing" className="font-medium underline underline-offset-4">
              View Plans
            </Link>
          </div>
        )}
      </section>

      {/* Created Links List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Recent Links
          </h2>
          <Link to="/links" className="text-xs font-medium text-primary hover:underline">
            View full history
          </Link>
        </div>

        {shortenedLinks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 bg-card/50 p-10 text-center">
            <Link2 className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">No links created yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Paste a URL above and click Shorten URL to generate your first short link.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {shortenedLinks.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border/60 bg-card p-4 text-card-foreground shadow-sm sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={item.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                    >
                      <span>{item.shortUrl}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <span className="text-xs text-muted-foreground">{item.createdAt}</span>
                    {typeof item.totalClicks === "number" && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        {item.totalClicks} {item.totalClicks === 1 ? "click" : "clicks"}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{item.originalUrl}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(item)}
                    className="gap-1.5"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-primary" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveFromList(item.id)}
                    aria-label="Remove from list"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}