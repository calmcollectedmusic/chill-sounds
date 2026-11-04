export function formatTime(seconds?: number | string | null) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function songPath(song: {
  id: string
  slug?: string
  artist?: { slug?: string; id?: string } | null
}) {
  const artist = song.artist?.slug || song.artist?.id || "artist"
  const slug = song.slug || song.id
  return `/song/${artist}/${slug}`
}

export function artistPath(artist?: { id?: string; slug?: string } | null) {
  if (!artist?.id) return "/browse"
  return `/artist/${artist.id}`
}

export function playlistPath(playlist: { id: string; slug?: string; name?: string }) {
  const slug = playlist.slug || slugify(playlist.name || playlist.id)
  return `/playlist/${slug}/${playlist.id}`
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export function hasPlan(plan?: number | string | null) {
  return Boolean(plan && plan !== 0 && plan !== "0")
}
