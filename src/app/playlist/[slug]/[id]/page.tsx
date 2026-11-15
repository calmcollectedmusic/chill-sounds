import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { Cover } from "@/components/cover"
import { PlaySongs } from "@/components/play-songs"
import { TrackTable } from "@/components/track-table"
import { playlistDocument, playlistSongs } from "@/lib/catalog"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const playlist = await playlistDocument(id)
  return {
    title: String(playlist.name || "Playlist"),
    description: playlist.description ? String(playlist.description) : undefined,
  }
}

export default function PlaylistPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading playlist…</p>}>
      <PlaylistContent params={params} />
    </Suspense>
  )
}

async function PlaylistContent({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { id } = await params
  const playlist = await playlistDocument(id)
  if (!playlist?.id) notFound()
  const songs = await playlistSongs(playlist.id)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end">
        <Cover src={playlist.image} alt="" className="size-48 rounded-3xl shadow-2xl" />
        <div>
          <p className="text-xs tracking-[0.2em] text-primary uppercase">Playlist</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">{playlist.name}</h1>
          {playlist.description ? (
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{playlist.description}</p>
          ) : null}
          <p className="mt-2 text-xs text-muted-foreground">
            {(songs.hits || []).length || playlist.song?.length || 0} tracks
          </p>
          <div className="mt-4">
            <PlaySongs songs={songs.hits || []} label="Play" />
          </div>
        </div>
      </header>
      <TrackTable songs={songs.hits || []} empty="This playlist has no playable tracks." />
    </div>
  )
}
