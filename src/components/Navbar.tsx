import { useEffect, useRef, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  BarChart3,
  ChevronDown,
  DollarSign,
  FileText,
  Home,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Sparkles,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"

const PRIMARY_LINKS = [
  { label: "Home", to: "/", icon: Home },
  { label: "Link Board", to: "/link-board", icon: LayoutDashboard },
  { label: "Analytics", to: "/analytics", icon: BarChart3 },
  { label: "MyUrls", to: "/links", icon: Link2 },
  { label: "Notes", to: "/notes-list", icon: FileText },
]

const SECONDARY_LINKS = [
  { label: "Pricing", to: "/pricing", icon: DollarSign },
  { label: "Features", to: "/features", icon: Sparkles }
]

export function Navbar() {
  const appName = import.meta.env.VITE_APP_NAME;
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown on route change
  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  async function handleLogout() {
    setOpen(false)
    await logout?.()
    navigate("/login")
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Link2 className="h-4 w-4" />
          </span>
          <span>{appName}</span>
        </Link>

        {/* Right Actions: Login & Get Started when logged out, Dropdown when logged in */}
        {!user ? (
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm">
              <Link to="/login">Login</Link>
            </Button>
            <Button size="sm">
              <Link to="/register">Get Started</Link>
            </Button>
          </div>
        ) : (
          <div className="relative" ref={dropdownRef}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-haspopup="menu"
              className="gap-2"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span>Menu</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 ${
                  open ? "rotate-180" : ""
                }`}
              />
            </Button>

            {open && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl border border-border/60 bg-popover p-1.5 text-popover-foreground shadow-lg ring-1 ring-black/5"
              >
                {/* User header */}
                <div className="px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {user.name || "Account"}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
                </div>

                <hr className="my-1 border-border/60" />

                {/* Top links: Home, Dashboard, Analytics, MyUrls */}
                <div className="space-y-0.5">
                  {PRIMARY_LINKS.map((item) => {
                    const Icon = item.icon
                    const isActive = location.pathname === item.to
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                          isActive
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-foreground hover:bg-muted"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                </div>

                {/* Separator */}
                <hr className="my-1.5 border-border/60" />

                {/* Bottom links: Pricing, Features, About */}
                <div className="space-y-0.5">
                  {SECONDARY_LINKS.map((item) => {
                    const Icon = item.icon
                    const isActive = location.pathname === item.to
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                          isActive
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                </div>

                <hr className="my-1.5 border-border/60" />

                {/* Logout */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}