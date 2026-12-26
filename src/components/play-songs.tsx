"use client"

import type { ReactNode } from "react"
import { Pause, Play } from "lucide-react"

import { Button } from "@/components/ui/button"
import { usePlayer } from "@/components/player/player-provider"
import { catalogClient } from "@/lib/catalog-client"
import type { SearchResult, Song } from "@/lib/types"

export function playableSongs(songs: Song[]) {
  return songs.filter(
    (song) => song.mp3 && song.permit_stream !== 0 && song.permit_stream !== "0"
  )
}

export function PlaySongs({
  songs,
  label = "Play",
  size = "default",
  className,
  children,
}: {
  songs: Song[]
  label?: string
  size?: "default" | "lg"
  className?: string
  children?: ReactNode
}) {
  const player = usePlayer()
  const queue = playableSongs(songs)
  if (!queue.length) return null
  const active = player.current?.id === queue[0].id && player.playing
  return (
    <Button size={size} className={className} onClick={() => player.play(queue[0], queue)}>
      {children || (
        <>
          {active ? <Pause /> : <Play />}
          {label}
        </>
      )}
    </Button>
  )
}

export function PlayPlaylistButton({
  id,
  className,
}: {
  id: string
  className?: string
}) {
  const player = usePlayer()
  return (
    <button
      type="button"
      aria-label="Play playlist"
      className={className}
      onClick={async (event) => {
        event.preventDefault()
        event.stopPropagation()
        const result = await catalogClient<SearchResult<Song>>(`playlist/playlist/${id}`)
        const queue = playableSongs(result.hits || [])
        if (queue[0]) player.play(queue[0], queue)
      }}
    >
      <Play className="size-4 fill-current" />
    </button>
  )
}
