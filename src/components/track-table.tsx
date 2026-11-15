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
    <div className="divide-y divide-white/8">
      <DownloadDialog song={downloadSong} onOpenChange={(open) => { if (!open) setDownloadSong(null) }} />
      {playable.map(({ song, index }) => {
        const active = player.current?.id === song.id
        return (
          <div
            key={`${song.id}-${index}`}
            id={rowIds?.[index]}
            className={`grid cursor-pointer items-center gap-3 px-1 py-2.5 ${
              showAlbum
                ? "md:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.9fr)_4.5rem_auto]"
                : "md:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_4.5rem_auto]"
            } ${rowIds?.[index] ? "scroll-mt-20" : ""} ${active ? "bg-white/8" : "hover:bg-white/5"}`}
            onClick={(event) => {
              const target = event.target
              if (!(target instanceof Element) || target.closest("a, button")) return
              player.play(song, queue)
            }}
          >
            <button
              className="relative size-12 overflow-hidden rounded-lg"
              onClick={() => player.play(song, queue)}
              aria-label={`Play ${song.name}`}
            >
              <Cover src={song.thumb || song.image} alt="" className="size-full" />
              <span className="absolute inset-0 grid place-items-center bg-black/25 text-white opacity-0 transition hover:opacity-100">
                {active && player.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </span>
            </button>
            <div className="min-w-0">
              <Link href={songPath(song)} className="block w-fit max-w-full truncate text-sm font-medium hover:text-primary">
                {song.name}
              </Link>
              <Link href={artistPath(song.artist)} className="block w-fit max-w-full truncate text-xs text-muted-foreground hover:text-foreground">
                {song.artist?.text || "Chill Sounds"}
              </Link>
              {showAlbum ? (
                <p className="truncate text-xs text-muted-foreground md:hidden">
                  {song.album?.text || song.album?.name}
                </p>
              ) : null}
            </div>
            {showAlbum ? (
              <p className="hidden truncate text-xs text-muted-foreground md:block">
                {song.album?.text || song.album?.name}
              </p>
            ) : null}
            <p className="hidden truncate text-xs text-muted-foreground md:block">
              {(song.tags || [])
                .slice(0, 4)
                .map((tag) => tag.text)
                .join(" · ")}
            </p>
            <p className="hidden text-xs tabular-nums text-muted-foreground md:block">
              {formatTime(song.length)}
            </p>
            <div className="flex justify-end">
              {onRemove ? (
                <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="Remove" onClick={() => onRemove(song)}>
                  <X />
                </Button>
              ) : null}
              <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="Download" onClick={() => setDownloadSong(song)}>
                <Download />
              </Button>
              <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="Save" onClick={() => void player.like(song)}>
                <Heart />
              </Button>
              <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="Add to project" onClick={() => void player.saveToProject(song)}>
                <Plus />
              </Button>
              <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="Share" onClick={() => void player.share(song)}>
                <Share2 />
              </Button>
              <Button variant="ghost" size="icon-sm" className={actionButton} aria-label="License" onClick={() => player.license(song)}>
                <ShoppingBag />
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
