"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { PlaySongs } from "@/components/play-songs"
import { TrackTable } from "@/components/track-table"
import { Button } from "@/components/ui/button"
import { usePlayer } from "@/components/player/player-provider"
import { catalogClient, searchClient } from "@/lib/catalog-client"
import type { FeedItem, SearchResult, Song } from "@/lib/types"

export function LibraryView({
  title,
  source,
  empty,
}: {
  title: string
  source: "song/getLikes" | "song/getDownloads"
  empty: string
}) {
  const { user, ready } = usePlayer()
  const [songs, setSongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ready || !user) return
    let cancelled = false
    void (async () => {
      const feed = await catalogClient<SearchResult<FeedItem>>(source)
      const ids = (feed.hits || []).map((item) => item.primary?.id).filter((id): id is string => Boolean(id))
      if (cancelled) return
      if (!ids.length) {
        setSongs([])
        setLoading(false)
        return
      }
      const result = await searchClient<Song>("song", { max: 300, query: { ids } })
      const order = new Map(ids.map((id, index) => [id, index]))
      const hits = [...(result.hits || [])].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
      if (!cancelled) {
        setSongs(hits)
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [ready, source, user])

  if (!ready) {
    return <p className="px-4 py-16 text-sm text-muted-foreground">Loading {title.toLowerCase()}…</p>
  }
  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Log in to see songs saved on your account.</p>
        <Button className="mt-6" render={<Link href="/account" />}>
          Log in
        </Button>
      </div>
    )
  }

  if (loading) {
    return <p className="px-4 py-16 text-sm text-muted-foreground">Loading {title.toLowerCase()}…</p>
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-4 flex items-end justify-between">
        <h1 className="text-3xl font-semibold">{title}</h1>
        <PlaySongs songs={songs} />
      </div>
      <TrackTable songs={songs} empty={empty} />
    </div>
  )
}
