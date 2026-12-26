import type { Metadata } from "next"
import Link from "next/link"

import { HeroBanner } from "@/components/hero-banner"
import { PlaylistCard } from "@/components/playlist-card"
import { PlaySongs } from "@/components/play-songs"
import { TrackTable } from "@/components/track-table"
import { featuredPlaylists, searchCatalog } from "@/lib/catalog"
import type { Song } from "@/lib/types"

export const metadata: Metadata = {
  title: "Browse music",
  description: "Explore featured playlists and tracks in the Chill Sounds royalty-free music library.",
}

const chips = ["All", "Chill", "Upbeat", "Cinematic", "Acoustic", "Lofi", "Ambient", "Kids", "Holiday"]

export default async function BrowsePage() {
  const [playlists, featured] = await Promise.all([
    featuredPlaylists(12),
    searchCatalog<Song>("song", {
      max: 8,
      direction: "asc",
      field: "order",
      query: { and: [["featured", "=", "1"]] },
    }),
  ])
  const tracks = featured.hits || []

  return (
    <div>
      <HeroBanner
        title="Every mood, every moment."
        action={
          <PlaySongs
            songs={tracks}
            label="Play mix"
            className="h-auto rounded-full bg-dusk px-5 py-3 font-semibold text-cream hover:bg-dusk/90"
          />
        }
      />
      <div className="mt-8 flex gap-2 overflow-x-auto pb-1">
        {chips.map((chip) => (
          <Link
            key={chip}
            href={chip === "All" ? "/music" : `/music?q=${encodeURIComponent(chip)}`}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
              chip === "All"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {chip}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-sm text-muted-foreground">
        <Link href="/browse/mood" className="hover:text-foreground">
          Moods
        </Link>
        <Link href="/browse/genre" className="hover:text-foreground">
          Genres
        </Link>
        <Link href="/browse/instrument" className="hover:text-foreground">
          Instruments
        </Link>
      </div>
      <h2 className="mt-10 text-2xl font-bold">Featured playlists</h2>
      <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {(playlists.hits || []).map((playlist) => (
          <PlaylistCard key={playlist.id} playlist={playlist} />
        ))}
      </div>
      <h2 className="mt-12 text-2xl font-bold">Featured tracks</h2>
      <div className="mt-5">
        <TrackTable songs={tracks} empty="No featured tracks yet." />
      </div>
    </div>
  )
}
