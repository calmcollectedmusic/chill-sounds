"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Menu, Search } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { usePlayer } from "@/components/player/player-provider"

const links = [
  { href: "/playlists", label: "Playlists" },
  { href: "/browse/mood", label: "Browse" },
  { href: "/music", label: "Music" },
  { href: "/artists", label: "Artists" },
]

export function SiteHeader() {
  const { user, refreshSession } = usePlayer()
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  const logout = async () => {
    await fetch("/api/auth/logout?post=1", { method: "POST" })
    await refreshSession()
    router.push("/")
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link href="/" className="shrink-0" onClick={() => setOpen(false)}>
          <img src="/logo.svg" alt="Chill Sounds" className="h-7 w-auto" />
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active =
              link.href === "/browse/mood"
                ? pathname.startsWith("/browse")
                : pathname === link.href || pathname.startsWith(`${link.href}/`)
            return (
              <Button
                key={link.href}
                variant={active ? "secondary" : "ghost"}
                render={<Link href={link.href} />}
              >
                {link.label}
              </Button>
            )
          })}
        </nav>
        <form action="/music" className="relative ml-auto hidden w-full max-w-xs md:block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            placeholder="Search songs"
            className="h-8 w-full rounded-lg border border-white/10 bg-white/5 pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
          />
        </form>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Button variant="ghost" render={<Link href="/projects" />}>
                Projects
              </Button>
              <Button variant="ghost" render={<Link href="/saved" />}>
                Saved
              </Button>
              <Button variant="outline" onClick={() => void logout()}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" render={<Link href="/account" />}>
                Log in
              </Button>
              <Button render={<Link href="/account/signup" />}>Sign up</Button>
            </>
          )}
        </div>
        <Button
          className="ml-auto md:hidden"
          variant="ghost"
          size="icon"
          aria-label="Menu"
          onClick={() => setOpen((value) => !value)}
        >
          <Menu />
        </Button>
      </div>
      {open ? (
        <div className="grid gap-1 border-t border-white/10 px-4 py-3 md:hidden">
          <form action="/music" className="mb-2">
            <input
              name="q"
              placeholder="Search songs"
              className="h-9 w-full rounded-lg border border-white/10 bg-white/5 px-3 text-sm outline-none"
            />
          </form>
          {[
            ...links,
            { href: "/projects", label: "Projects" },
            { href: "/saved", label: "Saved" },
            { href: "/downloads", label: "Downloads" },
            { href: "/account", label: user ? "Account" : "Log in" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-2 py-2 text-sm"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <button className="rounded-lg px-2 py-2 text-left text-sm" onClick={() => void logout()}>
              Log out
            </button>
          ) : null}
        </div>
      ) : null}
    </header>
  )
}
