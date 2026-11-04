"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { Cover } from "@/components/cover"
import { Button } from "@/components/ui/button"
import { searchClient } from "@/lib/catalog-client"
import type { Artist } from "@/lib/types"

export function ArtistSearch() {
  const [text, setText] = useState("")
  const [query, setQuery] = useState("")
  const [artists, setArtists] = useState<Artist[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(text.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [text])

  useEffect(() => {
    let cancelled = false
    void searchClient<Artist>("artist", {
      max: 40,
      direction: "asc",
      field: "name.keyword",
      query: query ? { query } : {},
    }).then((result) => {
      if (cancelled) return
      setArtists(result.hits || [])
      setCount(result.count || 0)
      setPage(0)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [query])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Artists</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading ? "Searching" : `${count.toLocaleString()} artists`}
          </p>
        </div>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search artists"
          className="h-10 w-full max-w-xs rounded-xl border border-white/10 bg-white/5 px-3 text-sm outline-none focus:border-primary"
        />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {artists.map((artist) => (
          <Link key={artist.id} href={`/artist/${artist.id}`} className="group min-w-0">
            <Cover
              src={artist.image}
              alt=""
              className="aspect-square w-full rounded-full ring-1 ring-white/10 transition duration-500 group-hover:scale-[1.03]"
            />
            <p className="mt-3 truncate text-center text-sm">{artist.name}</p>
          </Link>
        ))}
      </div>
      {artists.length < count ? (
        <Button
          variant="outline"
          className="mt-6"
          onClick={async () => {
            const next = page + 1
            const result = await searchClient<Artist>("artist", {
              max: 40,
              page: next,
              direction: "asc",
              field: "name.keyword",
              query: query ? { query } : {},
            })
            setArtists((current) => [...current, ...(result.hits || [])])
            setPage(next)
          }}
        >
          Load more
        </Button>
      ) : null}
    </div>
  )
}
