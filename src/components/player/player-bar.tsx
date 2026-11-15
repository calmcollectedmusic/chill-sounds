"use client"

import { useState } from "react"
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Pause,
  Play,
  Share2,
  ShoppingBag,
  Volume2,
} from "lucide-react"

import { Cover } from "@/components/cover"
import { DownloadDialog } from "@/components/download-dialog"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { usePlayer } from "@/components/player/player-provider"
import { formatTime } from "@/lib/format"

function first(value: number | readonly number[]) {
  return Array.isArray(value) ? value[0] : value
}

export function PlayerBar() {
  const player = usePlayer()
  const [downloadOpen, setDownloadOpen] = useState(false)
  if (!player.current) return null
  const song = player.current

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto grid max-w-7xl items-center gap-3 px-4 py-3 md:grid-cols-[minmax(0,1.1fr)_minmax(220px,1.4fr)_auto]">
        <div className="flex min-w-0 items-center gap-3">
          <Cover src={song.thumb || song.image} alt="" className="size-12 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{song.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {song.artist?.text || "Chill Sounds"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={player.previous} aria-label="Previous song">
            <ChevronLeft className="size-5" />
          </Button>
          <Button size="icon-lg" onClick={player.toggle} aria-label={player.playing ? "Pause" : "Play"}>
            {player.playing ? <Pause /> : <Play />}
          </Button>
          <Button variant="ghost" size="icon" onClick={player.next} aria-label="Next song">
            <ChevronRight className="size-5" />
          </Button>
          <span className="w-10 text-xs tabular-nums text-muted-foreground">
            {formatTime(player.progress * player.duration)}
          </span>
          <Slider
            value={[player.progress * 100]}
            max={100}
            step={0.1}
            onValueChange={(value) => player.seek(first(value) / 100)}
            aria-label="Seek"
          />
          <span className="w-10 text-xs tabular-nums text-muted-foreground">
            {formatTime(player.duration)}
          </span>
        </div>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" aria-label="Save" onClick={() => void player.like(song)}>
            <Heart />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Add to project" onClick={() => void player.saveToProject(song)}>
            <span className="text-lg leading-none">+</span>
          </Button>
          <Button variant="ghost" size="icon" aria-label="Share" onClick={() => void player.share(song)}>
            <Share2 />
          </Button>
          <Button variant="ghost" size="icon" className="cursor-pointer hover:text-primary" aria-label="Download" onClick={() => setDownloadOpen(true)}>
            <Download />
          </Button>
          <DownloadDialog song={downloadOpen ? song : null} onOpenChange={setDownloadOpen} />
          <Button variant="ghost" size="icon" aria-label="License" onClick={() => player.license(song)}>
            <ShoppingBag />
          </Button>
          <Volume2 className="ml-2 size-4 text-muted-foreground" />
          <Slider
            className="w-20"
            value={[player.volume * 100]}
            max={100}
            onValueChange={(value) => player.setVolume(first(value) / 100)}
            aria-label="Volume"
          />
        </div>
      </div>
    </div>
  )
}
