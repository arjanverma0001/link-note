import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Link2,
  MousePointerClick,
  Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"

interface UrlHistoryItem {
  _id: string
  shortUrl: string
  originalUrl: string
  createdAt: string
  totalClicks: number
  lastVisitedAt?: string | null
}

interface PaginationMeta {
  page: number
  limit: number
  totalItems: number
  totalPages: number
}

interface MyUrlsApiResponse {
  status?: boolean
  data?: UrlHistoryItem[]
  pagination?: PaginationMeta
}

function getFullShortUrl(shortCode: string): string {
  const backendOrigin = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(
    /\/api\/?$/,
    ""
  )
  return `${backendOrigin}/${shortCode.replace(/^\/+/, "")}`
}

function formatDate(value?: string | null): string {
  if (!value) return "Never"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function MyUrls() {
  const [items, setItems] = useState<UrlHistoryItem[]>([])
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    totalItems: 0,
    totalPages: 1,
  })
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function fetchUrls() {
      setLoading(true)
      setError(null)
      try {
        const { data } = await api.get<MyUrlsApiResponse>(
          `/url/my?page=${pagination.page}&limit=${pagination.limit}`
        )
        if (!active) return
        setItems(data.data ?? [])
        if (data.pagination) {
          setPagination(data.pagination)
        }
      } catch {
        if (active) {
          setError("Could not load your shortened URL history.")
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchUrls()
    return () => {
      active = false
    }
  }, [pagination.page, pagination.limit])

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.shortUrl.toLowerCase().includes(q) || item.originalUrl.toLowerCase().includes(q)
    )
  }, [items, search])

  async function handleCopy(item: UrlHistoryItem) {
    try {
      await navigator.clipboard.writeText(getFullShortUrl(item.shortUrl))
      setCopiedId(item._id)
      setTimeout(() => setCopiedId((prev) => (prev === item._id ? null : prev)), 2000)
    } catch {
      setError("Clipboard permission denied.")
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-4">
      <div className="flex flex-col justify-between gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-sm font-medium text-primary">Link History</p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Your Shortened URLs</h1>
          <p className="text-sm text-muted-foreground">
            Track total clicks, last visit timestamps, and destination links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5">
            <Link className="inline-flex items-center gap-1.5" to="/link-board">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Link Board</span>
            </Link>
          </Button>
          <Button size="sm" className="gap-1.5">
            <Link className="inline-flex items-center gap-1.5" to="/analytics">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Analytics</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by short code or original URL..."
          aria-label="Filter URLs"
          className="h-10 w-full rounded-lg border border-input bg-background pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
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
          Loading your links...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/60 bg-card/50 p-10 text-center">
          <Link2 className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">No matching URLs found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Create a new short link from your dashboard to see it here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
          <div className="divide-y divide-border/60">
            {filteredItems.map((item) => {
              const fullUrl = getFullShortUrl(item.shortUrl)
              return (
                <div
                  key={item._id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={fullUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                      >
                        <span>{fullUrl}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                        <MousePointerClick className="h-3 w-3 text-primary" />
                        {item.totalClicks} {item.totalClicks === 1 ? "click" : "clicks"}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{item.originalUrl}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Created {formatDate(item.createdAt)} · Last visit:{" "}
                      {formatDate(item.lastVisitedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopy(item)}
                      className="gap-1.5"
                    >
                      {copiedId === item._id ? (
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
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} total links)
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1 || loading}
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
              }
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() =>
                setPagination((prev) => ({
                  ...prev,
                  page: Math.min(prev.totalPages, prev.page + 1),
                }))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}