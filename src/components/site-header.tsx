"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Compass,
  Download,
  FolderKanban,
  Heart,
  House,
  Library,
  ListMusic,
  Menu,
  Mic2,
  Search,
  X,
} from "lucide-react"
import { useState } from "react"

import { usePlayer } from "@/components/player/player-provider"
import { hasPlan } from "@/lib/format"
import { cn } from "@/lib/utils"

const links = [
  { href: "/", label: "Home", icon: House, match: (path: string) => path === "/" },
  { href: "/browse", label: "Discover", icon: Compass, match: (path: string) => path.startsWith("/browse") },
  { href: "/playlists", label: "Playlists", icon: ListMusic, match: (path: string) => path.startsWith("/playlist") },
  { href: "/saved", label: "Favorites", icon: Heart, match: (path: string) => path.startsWith("/saved") },
  { href: "/downloads", label: "Downloads", icon: Download, match: (path: string) => path.startsWith("/downloads") },
  { href: "/music", label: "Music", icon: Library, match: (path: string) => path.startsWith("/music") || path.startsWith("/song") },
  { href: "/artists", label: "Artists", icon: Mic2, match: (path: string) => path.startsWith("/artist") },
  { href: "/projects", label: "Projects", icon: FolderKanban, match: (path: string) => path.startsWith("/project") },
]

export function SiteFrame({ children }: { children: React.ReactNode }) {
  const { user, current, refreshSession } = usePlayer()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const showSearch = !pathname.startsWith("/music") && !pathname.startsWith("/account")
  const subscribed = hasPlan(user?.plan)

  const logout = async () => {
    await fetch("/api/auth/logout?post=1", { method: "POST" })
    await refreshSession()
    router.push("/")
    setOpen(false)
  }

  return (
    <div className="flex min-h-full">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-dusk p-6 md:flex",
          current ? "pb-28" : "",
        )}
      >
        <Link href="/">
          <img src="/brand/logo-cream.svg" alt="Chill Sounds" className="h-8 w-auto" />
        </Link>
        <nav className="mt-10 space-y-1">
          {links.map((link) => {
            const active = link.match(pathname)
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon size={18} className={active ? "text-primary" : undefined} />
                {link.label}
              </Link>
            )
          })}
        </nav>
        <div className="mt-auto space-y-4">
          {user ? (
            <div className="px-1 text-sm">
              <p className="truncate font-medium">{user.first_name || user.text || user.email}</p>
              <button className="mt-1 text-muted-foreground hover:text-foreground" onClick={() => void logout()}>
                Log out
              </button>
            </div>
          ) : (
            <Link href="/account" className="block px-1 text-sm font-medium text-muted-foreground hover:text-foreground">
              Log in
            </Link>
          )}
          {subscribed ? null : (
            <div className="rounded-2xl bg-sunset p-5 text-primary-foreground">
              <p className="font-display text-lg font-bold">Go unlimited</p>
              <p className="mt-1 text-sm opacity-80">30 days free, then $15/mo.</p>
              <Link
                href="/account/billing"
                className="mt-4 inline-block rounded-full bg-dusk px-4 py-2 text-sm font-semibold text-cream"
              >
                Start trial
              </Link>
            </div>
          )}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 border-b border-border bg-background/90 px-4 py-3 backdrop-blur md:static md:border-0 md:bg-transparent md:px-10 md:pt-8 md:pb-0">
          <div className="flex items-center gap-3 md:hidden">
            <Link href="/" className="shrink-0">
              <img src="/brand/logo-cream.svg" alt="Chill Sounds" className="h-7 w-auto" />
            </Link>
            <button
              className="ml-auto grid size-9 place-items-center rounded-full text-foreground"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
          {showSearch ? (
            <form action="/music" className="mt-3 flex items-center gap-3 rounded-full border border-border bg-card px-5 py-3 md:mt-0">
              <Search size={18} className="text-muted-foreground" />
              <input
                name="q"
                placeholder="Search moods, genres, instruments…"
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </form>
          ) : null}
          {open ? (
            <nav className="mt-3 grid gap-1 md:hidden">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-xl px-3 py-2 text-sm"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              {user ? (
                <button className="rounded-xl px-3 py-2 text-left text-sm" onClick={() => void logout()}>
                  Log out
                </button>
              ) : (
                <Link href="/account" className="rounded-xl px-3 py-2 text-sm" onClick={() => setOpen(false)}>
                  Log in
                </Link>
              )}
            </nav>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  )
}
