import {
  BarChart3,
  FileText,
  Gauge,
  Link2,
  MousePointerClick,
  Type,
} from "lucide-react"

const features = [
  {
    icon: Link2,
    title: "Compact Slug Generation",
    description:
      "Convert long campaign, documentation, or referral links into clean short URLs with instant uniqueness checks.",
  },
  {
    icon: MousePointerClick,
    title: "Direct Redirect Handler",
    description:
      "Every /:shortUrl request resolves on the backend and redirects visitors to the destination URL.",
  },
  {
    icon: BarChart3,
    title: "Click Analytics & History",
    description:
      "Track total clicks, top-performing links, 7-day click trends, and full link history from your workspace.",
  },
  {
    icon: FileText,
    title: "Notion-Style Block Notes",
    description:
      "Create and manage cloud-saved notes with headings, bullet/numbered lists, checklists, tables, and / slash commands.",
  },
  {
    icon: Type,
    title: "Custom Typography & Indentation",
    description:
      "Customize font families, font sizes, text alignment, and list nesting with Tab and Shift+Tab support.",
  },
  {
    icon: Gauge,
    title: "Tiered Usage Quotas",
    description:
      "Scaled monthly link generation and workspace note limits across Free (100 links / 10 notes), Creator (10k links / 50 notes), and Team (Unlimited).",
  }
]

export function Features() {
  return (
    <div className="space-y-12 py-4">
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-medium text-primary">Features</p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Everything needed for smart links & structured notes
        </h1>
        <p className="text-muted-foreground">
          Built for fast redirects, rich block-based note-taking, tiered quotas, and resilient token
          authentication.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {features.map((feature) => {
          const Icon = feature.icon
          return (
            <div
              key={feature.title}
              className="flex flex-col justify-between rounded-xl border border-border/60 bg-card p-6 text-card-foreground shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-xl font-semibold tracking-tight">{feature.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}