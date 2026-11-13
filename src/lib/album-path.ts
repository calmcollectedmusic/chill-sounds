import { artistPath } from "@/lib/format"

export function albumAnchor(album?: { id?: string | null; slug?: string | null; name?: string | null; text?: string | null } | null) {
  const raw = String(album?.id || album?.slug || album?.name || album?.text || "tracks")
  const safe = raw.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-|-$/g, "")
  return `album-${safe || "tracks"}`
}

export function artistAlbumPath(
  artist?: { id?: string; slug?: string } | null,
  album?: { id?: string | null; slug?: string | null; name?: string | null; text?: string | null } | null
) {
  const base = artistPath(artist)
  if (!album || base === "/browse") return base
  return `${base}#${albumAnchor(album)}`
}
