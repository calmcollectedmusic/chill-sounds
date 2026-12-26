import type { Metadata } from "next"
import Link from "next/link"

import { PlaylistCard } from "@/components/playlist-card"
import { searchCatalog } from "@/lib/catalog"
import { playlistPath } from "@/lib/format"
import type { Category, Playlist } from "@/lib/types"

export const metadata: Metadata = { title: "Playlists" }

export default async function PlaylistsPage() {
  const [categories, playlists] = await Promise.all([
    searchCatalog<Category>("category", { max: 100, direction: "asc", field: "order" }),
    searchCatalog<Playlist>("playlist", {
      max: 500,
      direction: "asc",
      field: "name.keyword",
    }),
  ])

  const byId = new Map((playlists.hits || []).map((playlist) => [playlist.id, playlist]))
  const alphabetical = [...(playlists.hits || [])].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Playlists</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Curated sets from the Chill Sounds catalog.
          </p>
        </div>
      </div>

      {(categories.hits || [])
        .filter((category) => category.active === 1 || category.active === "1" || category.active == null)
        .map((category) => {
          const items = (category.playlist || [])
            .map((ref) => {
              const full = byId.get(ref.id)
              return {
                id: ref.id,
                name: full?.name || ref.text,
                slug: full?.slug,
                image: full?.image || ref.image,
                song: full?.song,
                description: full?.description,
              }
            })
            .filter((item) => item.song?.length || item.image)
          if (items.length < 2) return null
          return (
            <section key={category.id}>
              <h2 className="mb-5 text-2xl font-bold">{category.name}</h2>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {items.map((playlist) => (
                  <PlaylistCard key={playlist.id} playlist={playlist} />
                ))}
              </div>
            </section>
          )
        })}

      <section>
        <h2 className="mb-5 text-2xl font-bold">A–Z</h2>
        <div className="columns-2 gap-x-8 sm:columns-3 lg:columns-4">
          {alphabetical.map((playlist) => (
            <Link
              key={playlist.id}
              href={playlistPath(playlist)}
              className="mb-2 block truncate text-sm text-foreground/80 hover:text-foreground"
            >
              {playlist.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
