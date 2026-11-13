"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { mediaKey, resolveMediaUrl, signedMediaUrl } from "@/lib/storage"
import { cn } from "@/lib/utils"

export function HeroBanner({
  image,
  name,
  description,
  url,
}: {
  image?: string | null
  name?: string | null
  description?: string | null
  url?: string | null
}) {
  const [heroImage, setHeroImage] = useState<string | null>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    setShown(false)
    if (!mediaKey(image)) {
      setHeroImage(resolveMediaUrl(image))
      return
    }
    let cancelled = false
    void signedMediaUrl(image)
      .then((next) => {
        if (!cancelled) setHeroImage(next)
      })
      .catch(() => {
        if (!cancelled) setHeroImage(null)
      })
    return () => {
      cancelled = true
    }
  }, [image])

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-card">
      {heroImage ? (
        <img
          src={heroImage}
          alt=""
          ref={(node) => {
            if (node?.complete && node.naturalWidth > 0) setShown(true)
          }}
          onLoad={() => setShown(true)}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-1000 ease-out motion-reduce:transition-none",
            shown ? "opacity-100" : "opacity-0",
          )}
        />
      ) : null}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(100deg, oklch(0.16 0.03 262 / 0.92), oklch(0.16 0.03 262 / 0.45))",
        }}
      />
      <div className="relative max-w-xl px-6 py-14 sm:px-10 sm:py-20">
        <p className="text-xs tracking-[0.22em] text-primary uppercase">Chill Sounds</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          {name || "Music for quiet rooms"}
        </h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-foreground/80">
          {description ||
            "Playlists, artists, and a full catalog streamed from the current library. Guests hear a short preview. An account plays the whole song."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={url || "/playlists"}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            {url ? "Open" : "Featured playlists"}
          </Link>
          <Link
            href="/music"
            className="inline-flex h-9 items-center rounded-lg border border-white/15 px-4 text-sm"
          >
            Search music
          </Link>
        </div>
      </div>
    </section>
  )
}
