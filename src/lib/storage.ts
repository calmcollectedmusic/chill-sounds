const DEFAULT_CDN = "https://calm.nyc3.cdn.digitaloceanspaces.com/objects/"

function rewriteHosts() {
  return (process.env.NEXT_PUBLIC_AUDIO_REWRITE_HOSTS ||
    "calm.nyc3.cdn.digitaloceanspaces.com,calm.nyc3.digitaloceanspaces.com")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean)
}

/**
 * Playback and artwork stay on DigitalOcean Spaces until AUDIO public base
 * is pointed at S3 (or CloudFront). Stored paths are unchanged; only the host
 * is swapped, so the object keys can be copied as-is.
 */
export function resolveMediaUrl(value?: string | null) {
  if (!value) return null
  const cdnBase = (
    process.env.NEXT_PUBLIC_AUDIO_CDN_BASE || DEFAULT_CDN
  ).replace(/\/?$/, "/")
  const publicBase = process.env.NEXT_PUBLIC_AUDIO_PUBLIC_BASE?.replace(
    /\/$/,
    ""
  )

  let url: URL | null = null
  try {
    url = new URL(value)
  } catch {
    const relative = `${cdnBase}${value.replace(/^\//, "")}`
    if (!publicBase) return relative
    try {
      url = new URL(relative)
    } catch {
      return relative
    }
  }

  if (!publicBase || !rewriteHosts().includes(url.host)) return url.toString()
  return `${publicBase}${url.pathname}${url.search}`
}

export function artworkUrl(song: { thumb?: string | null; image?: string | null }) {
  return resolveMediaUrl(song.thumb || song.image) || "/cover.svg"
}
