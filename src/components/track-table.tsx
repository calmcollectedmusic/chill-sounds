"use client"

import Link from "next/link"
import { useState } from "react"
import { Download, Heart, Pause, Play, Plus, Share2, ShoppingBag, X } from "lucide-react"

import { DownloadDialog } from "@/components/download-dialog"
import { Button } from "@/components/ui/button"
import { Cover } from "@/components/cover"
import { usePlayer } from "@/components/player/player-provider"
import { artistPath, formatTime, songPath } from "@/lib/format"
import type { Song } from "@/lib/types"

const actionButton =
  "cursor-pointer text-muted-foreground transition-colors hover:bg-white/12 hover:text-primary"

export function TrackTable({
  songs,
  empty = "No tracks match that search.",
  onRemove,
  showAlbum = false,
  rowIds,
}: {
  songs: Song[]
  empty?: string
  onRemove?: (song: Song) => void
  showAlbum?: boolean
  rowIds?: Array<string | undefined>
}) {
  const player = usePlayer()
  const [downloadSong, setDownloadSong] = useState<Song | null>(null)
  const playable = songs.flatMap((song, index) => (song.mp3 ? [{ song, index }] : []))

  if (!playable.length) {
    return <p className="py-10 text-sm text-muted-foreground">{empty}</p>
  }

  const queue = playable.map((item) => item.song)

  return (
    <div className="space-y-3">
      <DownloadDialog song={downloadSong} onOpenChange={(open) => { if (!open) setDownloadSong(null) }} />
      {playable.map(({ song, index }) => {
        const active = player.current?.id === song.id
        const playing = active && player.playing
        const tags = (song.tags || []).slice(0, 3)
        return (
          <div
            key={`${song.id}-${index}`}
            id={rowIds?.[index]}
            className={`group flex items-center gap-4 rounded-2xl border border-border bg-card/60 p-3 pr-4 transition hover:bg-accent ${
              rowIds?.[index] ? "scroll-mt-20" : ""
            }`}
            onClick={(event) => {
              const target = event.target
              if (!(target instanceof Element) || target.closest("a, button")) return
              player.play(song, queue)
            }}
          >
            <button
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl"
              onClick={() => player.play(song, queue)}
              aria-label={playing ? `Pause ${song.name}` : `Play ${song.name}`}
            >
              <Cover src={song.thumb || song.image} alt="" className="size-full" />
              <span
                data-on={playing}
                className="absolute inset-0 grid place-items-center bg-dusk/50 text-cream opacity-0 transition group-hover:opacity-100 data-[on=true]:opacity-100"
              >
                {playing ? <Pause className="size-5" /> : <Play className="size-5 fill-current" />}
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <Link href={songPath(song)} className="block w-fit max-w-full truncate font-semibold hover:text-primary">
                {song.name}
              </Link>
              <Link href={artistPath(song.artist)} className="block w-fit max-w-full truncate text-sm text-muted-foreground hover:text-foreground">
                {song.artist?.text || "Chill Sounds"}
              </Link>
              {showAlbum && (song.album?.text || song.album?.name) ? (
                <p className="truncate text-xs text-muted-foreground lg:hidden">
                  {song.album?.text || song.album?.name}
                </p>
              ) : null}
            </div>
            {showAlbum ? (
              <p className="hidden max-w-40 truncate text-sm text-muted-foreground xl:block">
                {song.album?.text || song.album?.name}
              </p>
            ) : null}
            {tags.length ? (
              <div className="hidden gap-2 lg:flex">
                {tags.map((tag) => (
                  <span key={tag.id} className="rounded-full bg-secondary px-3 py-1 text-xs text-muted-foreground">
                    {tag.text}
                  </span>
                ))}
              </div>
            ) : null}
            {playing ? (
              <div className="hidden h-5 items-end gap-0.5 sm:flex" aria-hidden>
                {[0, 0.2, 0.4, 0.1].map((delay) => (
                  <span key={delay} className="animate-eq h-full w-1 rounded bg-primary" style={{ animationDelay: `${delay}s` }} />
                ))}
              </div>
            ) : null}
            <span className="w-10 text-right text-sm tabular-nums text-muted-foreground">{formatTime(song.length)}</span>
            <div className="flex items-center gap-1 text-muted-foreground">
              {onRemove ? (
                <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="Remove" onClick={() => onRemove(song)}>
                  <X />
                </Button>
              ) : null}
              <Button variant="ghost" size="icon-sm" className={`${actionButton} hover:text-coral`} aria-label="Favorite" onClick={() => void player.like(song)}>
                <Heart />
              </Button>
              <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="Download" onClick={() => setDownloadSong(song)}>
                <Download />
              </Button>
              <Button variant="ghost" size="icon-sm" className={`${actionButton} hidden sm:inline-flex`} aria-label="Add to project" onClick={() => void player.saveToProject(song)}>
                <Plus />
              </Button>
              <Button variant="ghost" size="icon-sm" className={`${actionButton} hidden sm:inline-flex`} aria-label="Share" onClick={() => void player.share(song)}>
                <Share2 />
              </Button>
              <Button variant="ghost" size="icon-sm" className={`${actionButton} hidden md:inline-flex`} aria-label="License" onClick={() => player.license(song)}>
                <ShoppingBag />
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
