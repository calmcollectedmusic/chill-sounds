import { cacheLife } from "next/cache"

import { convexCatalog, convexEnabled } from "@/lib/convex-catalog"
import { encodePhp } from "@/lib/php-form"
import { searchPath } from "@/lib/search-path"
import type {
  ArtistPage,
  CatalogIndex,
  Playlist,
  SearchResult,
  Song,
  Taxonomy,
} from "@/lib/types"

export { searchPath }

const origin = () =>
  process.env.CATALOG_API_ORIGIN || "https://app.chillsounds.com"

export async function catalog<T>(path: string, body?: unknown): Promise<T> {
  "use cache"
  cacheLife("minutes")

  if (convexEnabled()) return convexCatalog<T>(path, body)

  const response = await fetch(`${origin()}/api/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Requested-With": "XMLHttpRequest",
      Referer: `${origin()}/`,
    },
    body: encodePhp(body ?? {}),
  })

  if (!response.ok) {
    throw new Error(`Catalog request failed (${response.status})`)
  }

  return response.json() as Promise<T>
}

export async function searchCatalog<T>(
  index: CatalogIndex,
  options?: {
    max?: number
    page?: number
    direction?: string
    field?: string
    query?: unknown
  }
) {
  return catalog<SearchResult<T>>(searchPath(index, options), options?.query ?? {})
}

export async function searchSongs(options?: {
  max?: number
  page?: number
  order?: string
  sort?: string
  query?: unknown
}) {
  return searchCatalog<Song>("song", {
    max: options?.max,
    page: options?.page,
    direction: options?.order ?? "desc",
    field: options?.sort ?? "released",
    query: options?.query,
  })
}

export async function searchTaxonomy(index: "genre" | "mood" | "instrument") {
  return searchCatalog<Taxonomy>(index, {
    max: 500,
    direction: "asc",
    field: "name.keyword",
  })
}

export async function featuredPlaylists(max = 12) {
  return catalog<SearchResult<Playlist>>(
    `playlist/search/featured/${max}/0/asc/order`
  )
}

export async function playlistDocument(id: string) {
  return catalog<Playlist>(`playlist/get/${encodeURIComponent(id)}`)
}

export async function playlistSongs(id: string) {
  return catalog<SearchResult<Song>>(`playlist/playlist/${encodeURIComponent(id)}`)
}

export async function artistPage(id: string) {
  return catalog<ArtistPage>(`artist/page/${encodeURIComponent(id)}`)
}

export async function songByPath(artist: string, slug: string) {
  return catalog<Song>(
    `song/get/${encodeURIComponent(artist)}/${encodeURIComponent(slug)}`
  )
}
