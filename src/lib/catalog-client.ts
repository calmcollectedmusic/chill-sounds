import { searchPath } from "@/lib/search-path"
import type { CatalogIndex, SearchResult } from "@/lib/types"

export async function catalogClient<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify(body ?? {}),
  })
  const text = await response.text()
  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error(text.slice(0, 160) || "Catalog request failed")
  }
}

export function searchClient<T>(
  index: CatalogIndex,
  options?: {
    max?: number
    page?: number
    direction?: string
    field?: string
    query?: unknown
  }
) {
  return catalogClient<SearchResult<T>>(searchPath(index, options), options?.query ?? {})
}

export function searchSongsClient(options?: {
  max?: number
  page?: number
  order?: string
  sort?: string
  query?: unknown
}) {
  return searchClient<import("@/lib/types").Song>("song", {
    max: options?.max,
    page: options?.page,
    direction: options?.order ?? "desc",
    field: options?.sort ?? "released",
    query: options?.query,
  })
}
