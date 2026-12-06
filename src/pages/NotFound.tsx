import { Link, useNavigate } from "react-router-dom"
import { ArrowLeft, Compass, Home } from "lucide-react"
import { Button } from "@/components/ui/button"

export function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-2xl items-center justify-center py-8">
      <div className="w-full rounded-xl border border-border/60 bg-card p-8 text-center text-card-foreground shadow-sm sm:p-10">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border/60 bg-muted/60 text-primary">
          <Compass className="h-6 w-6" />
        </div>

        <p className="text-xs font-semibold tracking-wider text-primary uppercase">Error 404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Page not found
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          The page or workspace resource you are looking for doesn&apos;t exist or may have been
          moved.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Go Back</span>
          </Button>

          <Button size="sm" className="gap-1.5">
            <Link to="/" className="inline-flex items-center gap-1.5">
              <Home className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}