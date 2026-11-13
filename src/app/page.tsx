import Link from "next/link"

import { Cover } from "@/components/cover"
import { PlaylistCard } from "@/components/playlist-card"
import { TrackTable } from "@/components/track-table"
import {
  featuredPlaylists,
  searchCatalog,
} from "@/lib/catalog"
import { getPresignedFileUrl } from "@/lib/s3"
import { mediaKey, resolveMediaUrl } from "@/lib/storage"
import type { Slide, Song, Taxonomy } from "@/lib/types"

export default async function HomePage() {
  const [playlists, newest, featured, genres, slides] = await Promise.all([
    featuredPlaylists(12),
    searchCatalog<Song>("song", { max: 8, direction: "desc", field: "released" }),
    searchCatalog<Song>("song", {
      max: 8,
      direction: "asc",
      field: "order",
      query: { and: [["featured", "=", "1"]] },
    }),
    searchCatalog<Taxonomy>("genre", {
      max: 8,
      direction: "asc",
      field: "order",
      query: { and: [["featured", "=", "1"]] },
    }),
    searchCatalog<Slide>("slide", {
      max: 6,
      direction: "asc",
      field: "order",
      query: {
        and: [
          ["featured", "=", "1"],
          ["active", "=", "1"],
        ],
        or: [["options.id", "=", "all"]],
      },
    }),
  ])

  const hero = (slides.hits || [])[0]
  const heroSource = hero?.image || playlists.hits?.[0]?.image
  const heroKey = mediaKey(heroSource)
  let heroImage = resolveMediaUrl(heroSource)
  if (heroKey) {
    try {
      heroImage = await getPresignedFileUrl(heroKey, 60 * 60)
    } catch {
      heroImage = null
    }
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-8">
      <section
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-card"
        style={
          heroImage
            ? {
                backgroundImage: `linear-gradient(100deg, oklch(0.16 0.03 262 / 0.92), oklch(0.16 0.03 262 / 0.45)), url(${heroImage})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        <div className="max-w-xl px-6 py-14 sm:px-10 sm:py-20">
          <p className="text-xs tracking-[0.22em] text-primary uppercase">Chill Sounds</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            {hero?.name || "Music for quiet rooms"}
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-foreground/80">
            {hero?.description ||
              "Playlists, artists, and a full catalog streamed from the current library. Guests hear a short preview. An account plays the whole song."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={hero?.url || "/playlists"}
              className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              {hero?.url ? "Open" : "Featured playlists"}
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

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-semibold">Featured playlists</h2>
          <Link href="/playlists" className="text-sm text-muted-foreground hover:text-foreground">
            See all
          </Link>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {(playlists.hits || []).map((playlist) => (
            <PlaylistCard key={playlist.id} playlist={playlist} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">New releases</h2>
        <TrackTable songs={newest.hits || []} empty="No new releases yet." />
      </section>

      {(featured.hits || []).length ? (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Featured tracks</h2>
          <TrackTable songs={featured.hits || []} />
        </section>
      ) : null}

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-semibold">Genres</h2>
          <Link href="/browse/genre" className="text-sm text-muted-foreground hover:text-foreground">
            Browse all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(genres.hits || []).map((genre) => (
            <Link
              key={genre.id}
              href={`/music?tag=${encodeURIComponent(genre.slug || genre.id)}&name=${encodeURIComponent(genre.name)}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-card ring-1 ring-white/10"
            >
              <Cover
                src={genre.image}
                alt=""
                className="size-full transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
              <span className="absolute right-3 bottom-3 left-3 text-sm font-medium">{genre.name}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
