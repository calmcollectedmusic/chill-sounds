"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Cover } from "@/components/cover"
import { PlaySongs } from "@/components/play-songs"
import { TrackTable } from "@/components/track-table"
import { Button } from "@/components/ui/button"
import { usePlayer } from "@/components/player/player-provider"
import { catalogClient } from "@/lib/catalog-client"
import type { Project, SearchResult, Song } from "@/lib/types"

export function ProjectView({ id }: { id: string }) {
  const { user, ready } = usePlayer()
  const [project, setProject] = useState<Project | null>(null)
  const [songs, setSongs] = useState<Song[]>([])
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (!ready || !user) return
    let cancelled = false
    void (async () => {
      const doc = await catalogClient<Project>(`project/get/${id}`)
      if (cancelled) return
      if (!doc.id) {
        setMessage(doc.message || "This project is not available.")
        return
      }
      setProject(doc)
      const result = await catalogClient<SearchResult<Song>>(`project/song_search/${id}`)
      const order = new Map((doc.song || []).map((song, index) => [song.id, index]))
      const hits = [...(result.hits || [])].sort(
        (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
      )
      if (!cancelled) setSongs(hits)
    })()
    return () => {
      cancelled = true
    }
  }, [id, ready, user])

  if (!ready) return <p className="px-4 py-16 text-sm text-muted-foreground">Loading project…</p>
  if (!user) {
    return (
      <div className="px-4 py-20 text-center">
        <Button render={<Link href="/account" />}>Log in to open projects</Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex items-end gap-4">
        <Cover src={project?.image} alt="" className="size-24 rounded-2xl" />
        <div>
          <p className="text-xs tracking-[0.2em] text-primary uppercase">Project</p>
          <h1 className="text-3xl font-semibold">{project?.name || "Project"}</h1>
          {project?.description ? <p className="mt-2 text-sm text-muted-foreground">{project.description}</p> : null}
        </div>
        <div className="ml-auto">
          <PlaySongs songs={songs} />
        </div>
      </header>
      {message ? <p className="text-sm text-destructive">{message}</p> : null}
      <TrackTable
        songs={songs}
        empty="Add songs from the catalog with the plus button on a track."
        onRemove={async (song) => {
          await catalogClient(`project/removeSong/${id}/${song.id}`)
          setSongs((current) => current.filter((item) => item.id !== song.id))
          toast.success("Removed from project")
        }}
      />
    </div>
  )
}
