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
    <Link href={playlistPath(playlist)} className="group min-w-0 text-left">
      <div className="relative overflow-hidden rounded-2xl bg-card">
        <Cover
          src={playlist.image}
          alt=""
          className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <PlayPlaylistButton
          id={playlist.id}
          className="absolute right-3 bottom-3 grid size-10 translate-y-2 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-glow transition group-hover:translate-y-0 group-hover:opacity-100"
        />
      </div>
      <p className="mt-3 truncate text-sm font-semibold">{playlist.name}</p>
      {count ? <p className="truncate text-xs text-muted-foreground">{count} tracks</p> : null}
    </Link>
  )
}
