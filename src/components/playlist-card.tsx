import Link from "next/link"

import { Cover } from "@/components/cover"
import { PlayPlaylistButton } from "@/components/play-songs"
import { playlistPath } from "@/lib/format"
import type { Playlist } from "@/lib/types"

export function PlaylistCard({
  playlist,
}: {
  playlist: Pick<Playlist, "id" | "name" | "slug" | "image" | "song" | "description">
}) {
  const count = playlist.song?.length
  return (
    <Link href={playlistPath(playlist)} className="group min-w-44">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-card ring-1 ring-white/10">
        <Cover
          src={playlist.image}
          alt=""
          className="size-full transition duration-500 group-hover:scale-105"
        />
        <PlayPlaylistButton
          id={playlist.id}
          className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition group-hover:opacity-100"
        />
      </div>
      <p className="mt-3 truncate text-sm font-medium">{playlist.name}</p>
      <p className="truncate text-xs tracking-wide text-muted-foreground uppercase">
        {count ? `${count} tracks` : playlist.description || "Playlist"}
      </p>
    </Link>
  )
}
