import { Outlet } from "react-router-dom"
import { Navbar } from "./Navbar"

export function Layout() {

    const appName = import.meta.env.VITE_APP_NAME || 'LiteUrl';
    return (
        <div className="relative flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
            {/* Subtle Top Ambient Glow */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-125 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-primary/15 via-background to-background"
            />

            <Navbar />

            {/* Dynamic Page Content */}
            <main className="flex-1 container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <Outlet />
            </main>

            {/* Footer */}
            <footer className="border-t border-border/40 py-6 text-center text-sm text-muted-foreground">
                <div className="container mx-auto max-w-7xl px-4">
                    © {new Date().getFullYear()} {appName}.
                </div>
            </footer>
        </div>
    )
}
