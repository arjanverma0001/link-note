import { Link } from "react-router-dom"
import { ArrowRight, FileText, Link2, ShieldCheck, Sparkles, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"

const highlights = [
  {
    icon: Link2,
    title: "Fast Short Links & Analytics",
    description:
      "Turn long URLs into clean short links with instant /:shortUrl redirects and click tracking.",
  },
  {
    icon: FileText,
    title: "Structured Block Notes",
    description:
      "Write and save rich notes with lists, Tab indentation, code snippets, custom fonts, and slash commands.",
  },
  {
    icon: ShieldCheck,
    title: "Protected Workspace & Quotas",
    description:
      "Authenticated access with seamless token renewal and clear monthly link and note limits per plan.",
  },
]

const steps = [
  {
    step: "01",
    title: "Create your account",
    description: "Sign in or register to unlock your personal workspace for short URLs and notes.",
  },
  {
    step: "02",
    title: "Shorten links & write notes",
    description:
      "Generate shareable short links in your dashboard and draft structured notes in the editor.",
  },
  {
    step: "03",
    title: "Share, track, and revisit",
    description:
      "Monitor link clicks, manage saved notes, and scale up whenever your plan limits grow.",
  },
]

export function Home() {
  const appName = import.meta.env.VITE_APP_NAME || "LiteUrl"
  const { isAuthenticated, user } = useAuth()

  return (
    <div className="space-y-20 py-6">
      {/* Hero */}
      <section className="mx-auto max-w-3xl space-y-6 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span>
            {isAuthenticated && user
              ? `Welcome back, ${user.name}`
              : `Short URLs and structured notes in ${appName}`}
          </span>
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Short links and structured notes in one place
        </h1>

        <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg">
          {appName} combines fast, trackable short URLs with a block-based note editor. Create
          shareable links, write rich notes with lists and code blocks, and manage both from your
          workspace.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {isAuthenticated ? (
            <>
              <Button size="lg" className="gap-2">
                <Link to="/link-board" className="flex items-center gap-2">
                  <span>Go to Link Board</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" className="gap-2">
                <Link to="/notes" className="flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  <span>Open Notes Editor</span>
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button size="lg" className="gap-2">
                <Link to="/register" className="flex items-center gap-2">
                  <span>Get Started Free</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg">
                <Link to="/login">Log in</Link>
              </Button>
            </>
          )}
        </div>
      </section>

      {/* Highlights */}
      <section className="grid gap-6 md:grid-cols-3">
        {highlights.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.title}
              className="rounded-xl border border-border/60 bg-card p-6 text-card-foreground shadow-sm transition-colors hover:border-border"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold tracking-tight">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          )
        })}
      </section>

      {/* How It Works */}
      <section className="space-y-8">
        <div className="mx-auto max-w-2xl space-y-2 text-center">
          <p className="text-sm font-medium text-primary">How it works</p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Shorten URLs and organize notes in minutes
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-border/60 bg-card p-6 text-card-foreground shadow-sm"
            >
              <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                Step {item.step}
              </span>
              <h3 className="mt-2 text-lg font-semibold tracking-tight">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}