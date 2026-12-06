import { Link } from "react-router-dom"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"

const tiers = [
    {
        name: "Free",
        price: "$0",
        cadence: "/month",
        description: "Great for personal bookmarks, quick notes, and testing short links.",
        features: [
            "Up to 100 short links / mo",
            "Up to 10 workspace notes",
            "Standard /:shortUrl redirects",
            "Basic link history & analytics",
        ],
        cta: "Start Free",
        to: "/register",
        featured: false,
    },
    {
        name: "Creator",
        price: "$12",
        cadence: "/month",
        description: "For creators, marketers, and builders sharing links and docs daily.",
        features: [
            "Up to 10,000 short links / mo",
            "Up to 50 workspace notes",
            "High-speed redirect routing",
            "Priority support",
            "Multi-device session sync",
        ],
        cta: "Get Started",
        to: "/register",
        featured: true,
    },
    {
        name: "Team",
        price: "$39",
        cadence: "/month",
        description: "For teams managing high-volume links, notes, and shared workflows.",
        features: [
            "Unlimited short links",
            "Unlimited workspace notes",
            "Dedicated API throughput",
            "Team access & roles",
            "Direct onboarding support",
        ],
        cta: "Contact Sales",
        to: "/register",
        featured: false,
    },
]

export function Pricing() {
    return (
        <div className="space-y-12 py-4">
            <div className="mx-auto max-w-2xl space-y-3 text-center">
                <p className="text-sm font-medium text-primary">Pricing</p>
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                    Plans that scale with your links & notes
                </h1>
                <p className="text-muted-foreground">
                    Start free and upgrade when your link volume and workspace notes grow.
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
                {tiers.map((tier) => (
                    <div
                        key={tier.name}
                        className={`flex flex-col justify-between rounded-xl border p-6 shadow-sm ${tier.featured
                            ? "border-primary bg-card text-card-foreground ring-1 ring-primary/30"
                            : "border-border/60 bg-card text-card-foreground"
                            }`}
                    >
                        <div className="space-y-6">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-semibold tracking-tight">{tier.name}</h2>
                                    {tier.featured && (
                                        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                                            Popular
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">{tier.description}</p>
                            </div>

                            <div className="flex items-baseline gap-1">
                                <span className="text-4xl font-bold tracking-tight">{tier.price}</span>
                                <span className="text-sm text-muted-foreground">{tier.cadence}</span>
                            </div>

                            <ul className="space-y-2.5 border-t border-border/60 pt-5 text-sm">
                                {tier.features.map((item) => (
                                    <li key={item} className="flex items-center gap-2.5 text-muted-foreground">
                                        <Check className="h-4 w-4 shrink-0 text-primary" />
                                        <span className="text-foreground">{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="pt-8">
                            <Button
                                className="w-full"
                                variant={tier.featured ? "default" : "outline"}
                            >
                                <Link to={tier.to} className="w-full text-center">
                                    {tier.cta}
                                </Link>
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}