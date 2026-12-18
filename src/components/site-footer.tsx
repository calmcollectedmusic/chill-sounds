"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

const columns = [
  {
    title: "Home",
    href: "/",
    links: [
      { href: "/account", label: "Login" },
      { href: "https://chillsounds.com/license", label: "Enterprise" },
      { href: "https://chillsounds.com/terms", label: "Legal" },
      { href: "https://chillsounds.com/privacy", label: "Privacy" },
      { href: "https://chillsounds.com/faq", label: "FAQ" },
      { href: "https://chillsounds.com/license#contact-us", label: "Contact Us" },
    ],
  },
  {
    title: "Catalog",
    href: "/",
    links: [
      { href: "/music", label: "Music" },
      { href: "/playlists", label: "Playlists" },
      { href: "/music", label: "Search" },
      { href: "/downloads", label: "Downloads" },
    ],
  },
  {
    title: "Sub-Labels",
    links: [
      { href: "https://cacmg.com", label: "Calm and Collected Music Group" },
      { href: "https://chillcaterpillar.com", label: "Chill Caterpillar" },
      { href: "https://chilltone.com", label: "Chill Tone" },
      { href: "https://chilllemon.com", label: "Chill Lemon" },
      { href: "https://chillpalm.com", label: "Chill Palm" },
      { href: "#", label: "Chill Kids" },
    ],
  },
]

const socials = [
  { href: "https://www.facebook.com/cacmusicgroup", label: "Facebook" },
  { href: "https://instagram.com/cacmusicgroup", label: "Instagram" },
  { href: "https://twitter.com/cacmusicgroup", label: "Twitter" },
]

function FooterLink({ href, label }: { href: string; label: string }) {
  const className = "hover:text-primary"
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {label}
      </Link>
    )
  }
  return (
    <a href={href} className={className} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined}>
      {label}
    </a>
  )
}

export function SiteFooter() {
  const [year, setYear] = useState(2026)

  useEffect(() => {
    setYear(new Date().getFullYear())
  }, [])

  return (
    <footer className="border-t border-white/10 px-4 py-10 text-sm text-muted-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]">
        <Link href="/" className="h-fit">
          <img src="/logo.svg" alt="Chill Sounds" className="h-8 w-auto opacity-80" />
        </Link>
        {columns.map((column) => (
          <section key={column.title}>
            <h2 className="font-medium text-foreground">
              {column.href ? (
                <Link href={column.href} className="hover:text-primary">
                  {column.title}
                </Link>
              ) : (
                column.title
              )}
            </h2>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={link.label}>
                  <FooterLink href={link.href} label={link.label} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div className="flex gap-4">
          {socials.map((social) => (
            <a key={social.label} href={social.href} target="_blank" rel="noreferrer" className="hover:text-primary">
              {social.label}
            </a>
          ))}
        </div>
        <p>Copyright {year} Chill Sounds Music Group</p>
      </div>
    </footer>
  )
}
