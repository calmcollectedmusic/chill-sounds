import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { AlbumScroll } from "@/components/album-scroll"
import { Cover } from "@/components/cover"
import { PlaySongs } from "@/components/play-songs"
import { TrackTable } from "@/components/track-table"
import { artistPage } from "@/lib/catalog"
import { albumAnchor } from "@/lib/album-path"
import type { Song } from "@/lib/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const page = await artistPage(id)
  return { title: String(page.artist?.name || "Artist") }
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
  const albumTitle = (album: { name?: string; songs?: Song[] }) => {
    const titled = album.songs?.find((song) => song.album?.text || song.album?.name)
    return album.name || titled?.album?.text || titled?.album?.name || "Tracks"
  }
  const albums = (page.albums || [])
    .filter((album) => album.songs?.length)
    .sort((a, b) => albumTitle(a).localeCompare(albumTitle(b), undefined, { sensitivity: "base" }))
  const rows = albums.flatMap((album) => {
    let anchored = false
    const title = albumTitle(album)
    return (album.songs || []).map((song) => {
      const identity = {
        id: album.id || song.album?.id,
        slug: song.album?.slug,
        name: title,
        text: title,
      }
      const anchor = !anchored && song.mp3 ? albumAnchor(identity) : undefined
      if (anchor) anchored = true
      return {
        song: { ...song, album: identity } as Song,
        anchor,
      }
    })
  })
  const songs = rows.map((row) => row.song)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end">
        <Cover src={artist.image} alt="" className="size-48 rounded-full shadow-2xl" />
        <div>
          <p className="text-xs tracking-[0.2em] text-primary uppercase">Artist</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">{artist.name}</h1>
          {artist.body ? <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{artist.body}</p> : null}
          <div className="mt-4">
            <PlaySongs songs={songs} label="Play artist" />
          </div>
        </div>
      </header>
      {songs.length ? (
        <>
          <AlbumScroll />
          <TrackTable songs={songs} showAlbum rowIds={rows.map((row) => row.anchor)} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">No albums are available for this artist.</p>
      )}
    </div>
  )
}
