import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { Cover } from "@/components/cover"
import { PlaySongs } from "@/components/play-songs"
import { songByPath } from "@/lib/catalog"
import { artistAlbumPath } from "@/lib/album-path"
import { artistPath, formatTime } from "@/lib/format"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ artist: string; slug: string }>
}): Promise<Metadata> {
  const { artist, slug } = await params
  const song = await songByPath(artist, slug)
  return {
    title: String(song.name || "Song"),
    description: song.artist?.text ? String(song.artist.text) : undefined,
  }
}

export default function SongPage({
  params,
}: {
  params: Promise<{ artist: string; slug: string }>
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading song…</p>}>
      <SongContent params={params} />
    </Suspense>
  )
}

async function SongContent({
  params,
}: {
  params: Promise<{ artist: string; slug: string }>
}) {
  const { artist, slug } = await params
  const song = await songByPath(artist, slug)
  if (!song?.id || song.active === 0 || song.active === "0") notFound()

  const rows = [
    ["Artist", song.artist?.text, artistPath(song.artist)],
    ["Album", song.album?.text || song.album?.name, artistAlbumPath(song.artist, song.album)],
    ["Label", song.label, ""],
    ["Length", formatTime(song.length), ""],
    ["BPM", song.bpm ? String(song.bpm) : "", ""],
    ["Key", song.key?.text, ""],
    ["Released", song.released ? song.released.slice(0, 10) : "", ""],
  ].filter((row) => row[1])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-card">
        <div className="grid gap-6 p-6 sm:grid-cols-[220px_minmax(0,1fr)] sm:p-8">
          <Cover src={song.image || song.thumb} alt="" className="aspect-square w-full rounded-2xl" />
          <div>
            <p className="text-xs tracking-[0.2em] text-primary uppercase">Song</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight">{song.name}</h1>
            <div className="mt-5">
              <PlaySongs songs={[song]} label="Play" />
            </div>
            <dl className="mt-8 divide-y divide-white/10">
              {rows.map(([label, value, href]) => (
                <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-2 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd>
                    {href ? (
                      <Link href={href} className="hover:text-primary">
                        {value}
                      </Link>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            {song.tags?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {song.tags.slice(0, 16).map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/music?tag=${encodeURIComponent(tag.id)}&name=${encodeURIComponent(tag.text)}`}
                    className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {tag.text}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
