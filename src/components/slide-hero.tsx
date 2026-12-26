"use client"

import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

import { Cover } from "@/components/cover"
import { HeroBanner } from "@/components/hero-banner"
import { PlaySongs } from "@/components/play-songs"
import { usePlayer } from "@/components/player/player-provider"
import { hasPlan } from "@/lib/format"
import type { SessionUser, Slide, Song } from "@/lib/types"
import { cn } from "@/lib/utils"

const playClass = "h-auto rounded-full bg-dusk px-5 py-3 font-semibold text-cream hover:bg-dusk/90"

export function SlideHero({ slides, mix }: { slides: Slide[]; mix: Song[] }) {
  const { user } = usePlayer()
  const visible = useMemo(
    () => [...slides].filter((slide) => canSee(slide, user)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [slides, user],
  )
  const [index, setIndex] = useState(0)
  const safeIndex = visible.length ? index % visible.length : 0
  const slide = visible[safeIndex]

  useEffect(() => {
    if (visible.length < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % visible.length)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [visible.length])

  if (!slide) {
    return (
      <HeroBanner
        title="Every mood, every moment."
        description="Playlists, artists, and a full catalog streamed from the current library."
        action={<PlaySongs songs={mix} label="Play mix" className={playClass} />}
      />
    )
  }

  const darkText = slide.color_mode === "dark"
  const blocky = slide.block_mode === "blocky"

  return (
    <section className="relative min-h-80 overflow-hidden rounded-3xl bg-dusk md:min-h-96">
      {slide.image ? <Cover src={slide.image} alt="" className="absolute inset-0 size-full" /> : <div className="absolute inset-0 bg-sunset" />}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: darkText
            ? "linear-gradient(100deg, oklch(0.97 0.02 75 / 0.9), oklch(0.97 0.02 75 / 0.2) 70%)"
            : "linear-gradient(100deg, oklch(0.13 0.02 35 / 0.86), oklch(0.13 0.02 35 / 0.15) 68%)",
        }}
      />
      <div className={cn("relative flex min-h-80 flex-col justify-end p-8 md:min-h-96 md:p-10", darkText ? "text-dusk" : "text-cream")}>
        <div className={cn("max-w-xl", blocky && (darkText ? "rounded-2xl bg-cream/85 p-6 text-dusk" : "rounded-2xl bg-dusk/80 p-6 text-cream"))}>
          <p className="text-sm font-semibold tracking-widest uppercase opacity-70">Featured</p>
          <h1 className="mt-2 text-4xl font-bold md:text-5xl">{slide.name}</h1>
          {slide.description ? <p className="mt-3 max-w-md text-sm leading-6 opacity-80">{slide.description}</p> : null}
          <div className="mt-6">
            {slide.url ? <SlideLink slide={slide} /> : <PlaySongs songs={mix} label="Play mix" className={playClass} />}
          </div>
        </div>
      </div>
      {visible.length > 1 ? (
        <div className="absolute right-4 bottom-4 flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous slide"
            className="grid size-9 place-items-center rounded-full bg-dusk/80 text-cream"
            onClick={() => setIndex((current) => (current - 1 + visible.length) % visible.length)}
          >
            <ChevronLeft size={18} />
          </button>
          {visible.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Show slide ${itemIndex + 1}`}
              className={cn("size-2 rounded-full", itemIndex === safeIndex ? "bg-cream" : "bg-cream/40")}
              onClick={() => setIndex(itemIndex)}
            />
          ))}
          <button
            type="button"
            aria-label="Next slide"
            className="grid size-9 place-items-center rounded-full bg-dusk/80 text-cream"
            onClick={() => setIndex((current) => (current + 1) % visible.length)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      ) : null}
    </section>
  )
}

function SlideLink({ slide }: { slide: Slide }) {
  const className = "inline-flex items-center rounded-full bg-dusk px-5 py-3 text-sm font-semibold text-cream"
  if (slide.url?.startsWith("/")) {
    return (
      <Link href={slide.url} className={className}>
        Open
      </Link>
    )
  }
  return (
    <a
      href={slide.url || "/"}
      target={slide.target === "_blank" ? "_blank" : undefined}
      rel={slide.target === "_blank" ? "noreferrer" : undefined}
      className={className}
    >
      Open
    </a>
  )
}

function canSee(slide: Slide, user: SessionUser | null) {
  const audience = slide.options?.id || "all"
  if (audience === "all") return true
  if (audience === "new_user") return !user
  if (audience === "user") return Boolean(user) && !hasPlan(user?.plan)
  if (audience === "customer") return Boolean(user) && hasPlan(user?.plan)
  return true
}
