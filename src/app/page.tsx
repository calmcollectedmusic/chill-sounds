import Link from "next/link"

import { Cover } from "@/components/cover"
import { PlaylistCard } from "@/components/playlist-card"
import { SlideHero } from "@/components/slide-hero"
import { TrackTable } from "@/components/track-table"
import { featuredPlaylists, searchCatalog } from "@/lib/catalog"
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
      max: 12,
      direction: "asc",
      field: "order",
      query: {
        and: [
          ["featured", "=", "1"],
          ["active", "=", "1"],
        ],
      },
    }),
  ])

  const mix = featured.hits?.length ? featured.hits : newest.hits || []

  return (
    <div className="flex flex-col gap-10">
      <SlideHero slides={slides.hits || []} mix={mix} />

      <section>
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Featured playlists</h2>
          <Link href="/playlists" className="text-sm text-muted-foreground hover:text-foreground">
            See all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {(playlists.hits || []).map((playlist) => (
            <PlaylistCard key={playlist.id} playlist={playlist} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold">New releases</h2>
        <TrackTable songs={newest.hits || []} empty="No new releases yet." />
      </section>

      {(featured.hits || []).length ? (
        <section>
          <h2 className="mb-5 text-2xl font-bold">Featured tracks</h2>
          <TrackTable songs={featured.hits || []} />
        </section>
      ) : null}

      <section>
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Genres</h2>
          <Link href="/browse/genre" className="text-sm text-muted-foreground hover:text-foreground">
            Browse all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {(genres.hits || []).map((genre) => (
            <Link
              key={genre.id}
              href={`/music?tag=${encodeURIComponent(genre.slug || genre.id)}&name=${encodeURIComponent(genre.name)}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-card"
            >
              <Cover src={genre.image} alt="" className="size-full transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-dusk/80 to-dusk/10" />
              <span className="absolute right-3 bottom-3 left-3 text-sm font-semibold">{genre.name}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
