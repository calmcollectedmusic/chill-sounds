"use client"

import { useState } from "react"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { usePlayer } from "@/components/player/player-provider"
import type { Song } from "@/lib/types"

const formats = [
  { type: "mp3" as const, label: "MP3", detail: "Standard audio", ready: (song: Song) => Boolean(song.mp3) },
  { type: "wav" as const, label: "WAV", detail: "Uncompressed", ready: (song: Song) => Boolean(song.wav) },
  { type: "zip" as const, label: "Stems", detail: "Separated tracks", ready: (song: Song) => Boolean(song.zip) },
]

export function DownloadDialog({
  song,
  onOpenChange,
}: {
  song: Song | null
  onOpenChange: (open: boolean) => void
}) {
  const player = usePlayer()
  const [current, setCurrent] = useState(song)
  if (song && song.id !== current?.id) setCurrent(song)
  const track = song ?? current
  const available = track ? formats.filter((format) => format.ready(track)) : []

  return (
    <Dialog open={Boolean(song)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Download</DialogTitle>
          <DialogDescription>{track?.name}</DialogDescription>
        </DialogHeader>
        {available.length ? (
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${available.length}, minmax(0, 1fr))` }}>
            {available.map((format) => (
              <button
                key={format.type}
                type="button"
                className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-5 text-center transition hover:border-primary/50 hover:bg-primary/15"
                onClick={() => {
                  if (!track) return
                  player.download(track, format.type)
                  onOpenChange(false)
                }}
              >
                <span className="block text-sm font-semibold tracking-wide">{format.label}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{format.detail}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No files are available for this track.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
