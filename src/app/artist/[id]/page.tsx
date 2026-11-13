import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { Cover } from "@/components/cover"
import { PlaySongs } from "@/components/play-songs"
import { TrackTable } from "@/components/track-table"
import { artistPage } from "@/lib/catalog"
import type { Song } from "@/lib/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const page = await artistPage(id)
  return { title: page.artist?.name || "Artist" }
}

export default function ArtistPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading artist…</p>}>
      <ArtistContent params={params} />
    </Suspense>
  )
}

async function ArtistContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const page = await artistPage(id)
  const artist = page.artist
  if (!artist?.id) notFound()
  const albums = (page.albums || []).filter((album) => album.songs?.length)
  const everything = albums.flatMap((album) => album.songs || [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end">
        <Cover src={artist.image} alt="" className="size-48 rounded-full shadow-2xl" />
        <div>
          <p className="text-xs tracking-[0.2em] text-primary uppercase">Artist</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">{artist.name}</h1>
          {artist.body ? <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{artist.body}</p> : null}
          <div className="mt-4">
            <PlaySongs songs={everything} label="Play artist" />
          </div>
        </div>
      </header>
      {albums.length ? (
        albums.map((album) => (
          <section key={album.id || album.name} className="mb-10">
            <div className="flex items-center gap-4 rounded-2xl bg-white/[0.05] px-4 py-4 ring-1 ring-white/10">
              <Cover src={album.image} alt="" className="size-16 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <p className="text-[11px] tracking-[0.16em] text-primary uppercase">Album</p>
                <h2 className="truncate text-lg font-medium">{album.name || "Tracks"}</h2>
                <p className="text-xs text-muted-foreground">{(album.songs || []).length} tracks</p>
              </div>
              <div className="ml-auto shrink-0">
                <PlaySongs songs={album.songs || []} label="Play" />
              </div>
            </div>
            <div className="mt-3 ml-6 border-l border-white/15 pl-4 sm:ml-8">
              <TrackTable songs={(album.songs || []) as Song[]} />
            </div>
          </section>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">No albums are available for this artist.</p>
      )}
    </div>
  )
}
