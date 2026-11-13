const DEFAULT_CDN = "https://calm.nyc3.cdn.digitaloceanspaces.com/objects/"
const S3_ORIGIN = "https://chill-sounds-music-catalog.s3.us-east-2.amazonaws.com"

function rewriteHosts() {
  return (process.env.NEXT_PUBLIC_AUDIO_REWRITE_HOSTS ||
    "calm.nyc3.cdn.digitaloceanspaces.com,calm.nyc3.digitaloceanspaces.com")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean)
}

function publicBase() {
  const configured = process.env.NEXT_PUBLIC_AUDIO_PUBLIC_BASE?.replace(/\/$/, "")
  if (!configured) return S3_ORIGIN
  try {
    const host = new URL(configured).host
    if (host === "chill-sounds-music-catalog.s3.amazonaws.com" || host.startsWith("chill-sounds-music-catalog.s3.")) {
      return S3_ORIGIN
    }
  } catch {
    return S3_ORIGIN
  }
  return configured
}

function isSpacesHost(host: string) {
  return host.endsWith("digitaloceanspaces.com")
}

function isPrivateBucketHost(host: string) {
  return host === "chill-sounds-music-catalog.s3.amazonaws.com" || host.startsWith("chill-sounds-music-catalog.s3.")
}

/**
 * Files already published on DigitalOcean stay on that public URL.
 * Private catalog-bucket URLs are rewritten onto the us-east-2 host
 * and signed before playback.
 */
export function resolveMediaUrl(value?: string | null) {
  if (!value) return null
  const cdnBase = (
    process.env.NEXT_PUBLIC_AUDIO_CDN_BASE || DEFAULT_CDN
  ).replace(/\/?$/, "/")
  const base = publicBase()

  let url: URL | null = null
  try {
    url = new URL(value)
  } catch {
    const relative = `${cdnBase}${value.replace(/^\//, "")}`
    if (!base) return relative
    try {
      url = new URL(relative)
    } catch {
      return relative
    }
  }

  if (isSpacesHost(url.host)) return url.toString()

  const regional = regionalBucketUrl(url)
  if (regional) return regional
  if (!base || !rewriteHosts().includes(url.host)) return url.toString()
  return `${base}${url.pathname}${url.search}`
}

function regionalBucketUrl(url: URL) {
  const bucket = "chill-sounds-music-catalog"
  const virtual = new Set([
    `${bucket}.s3.amazonaws.com`,
    `${bucket}.s3.us-east-1.amazonaws.com`,
    `${bucket}.s3.dualstack.us-east-1.amazonaws.com`,
  ])
  if (virtual.has(url.host)) return `${S3_ORIGIN}${url.pathname}${url.search}`
  const pathStyle = new Set([
    "s3.amazonaws.com",
    "s3.us-east-1.amazonaws.com",
    "s3.dualstack.us-east-1.amazonaws.com",
  ])
  if (!pathStyle.has(url.host)) return null
  const prefix = `/${bucket}`
  const path = url.pathname === prefix || url.pathname.startsWith(`${prefix}/`) ? url.pathname.slice(prefix.length) : url.pathname
  return `${S3_ORIGIN}${path || "/"}${url.search}`
}

export function artworkUrl(song: { thumb?: string | null; image?: string | null }) {
  return resolveMediaUrl(song.thumb || song.image) || "/cover.svg"
}

export function mediaKey(value?: string | null) {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\")) return null
  try {
    const key = decodeURIComponent(new URL(trimmed).pathname.replace(/^\/+/, ""))
    return key && !key.includes("..") ? key : null
  } catch {
    const key = trimmed.replace(/^\/+/, "")
    return key && !key.includes("://") ? key : null
  }
}

function needsSignature(value: string) {
  try {
    const host = new URL(value).host
    if (isSpacesHost(host)) return false
    return isPrivateBucketHost(host)
  } catch {
    return true
  }
}

export async function signedMediaUrl(value?: string | null) {
  if (!value) return null
  const trimmed = value.trim()
  if (!needsSignature(trimmed)) return resolveMediaUrl(trimmed)
  const key = mediaKey(trimmed)
  if (!key) return resolveMediaUrl(trimmed)
  const response = await fetch(`/api/media-url?key=${encodeURIComponent(key)}`)
  const data = (await response.json().catch(() => null)) as { url?: string; error?: string } | null
  if (!response.ok || !data?.url) throw new Error(data?.error || "Could not prepare that file")
  return data.url
}
