"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Cover } from "@/components/cover"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { usePlayer } from "@/components/player/player-provider"
import { catalogClient } from "@/lib/catalog-client"
import { slugify } from "@/lib/format"
import type { Project, SearchResult } from "@/lib/types"

export function ProjectsView() {
  const { user, ready } = usePlayer()
  const [projects, setProjects] = useState<Project[]>([])
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!ready || !user) return
    let cancelled = false
    void catalogClient<SearchResult<Project>>("project/search/100/0/desc/created").then((result) => {
      if (cancelled) return
      setProjects(result.hits || [])
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [ready, user, version])

  if (!ready) {
    return <p className="px-4 py-16 text-sm text-muted-foreground">Loading projects…</p>
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Projects</h1>
        <p className="mt-3 text-sm text-muted-foreground">Log in to build sets of songs for a film, podcast, or edit.</p>
        <Button className="mt-6" render={<Link href="/account" />}>
          Log in
        </Button>
      </div>
    )
  }

  if (loading) {
    return <p className="px-4 py-16 text-sm text-muted-foreground">Loading projects…</p>
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-semibold">Projects</h1>
      <form
        className="mt-6 grid gap-3 rounded-2xl border border-white/10 p-4 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={async (event) => {
          event.preventDefault()
          if (!name.trim()) return
          await catalogClient("crud/save/project", {
            name,
            slug: slugify(name),
            description,
            broadcast: 0,
          })
          toast.success("Project created")
          setName("")
          setDescription("")
          setVersion((current) => current + 1)
        }}
      >
        <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Project name" required />
        <Textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Notes"
          className="min-h-8"
        />
        <Button type="submit">Create</Button>
      </form>
      <div className="mt-8 divide-y divide-white/10">
        {projects.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">No projects yet. Create one, then add songs from any track.</p>
        ) : (
          projects.map((project) => (
            <Link key={project.id} href={`/project/${project.id}`} className="flex items-center gap-4 py-3">
              <Cover src={project.image} alt="" className="size-14 rounded-lg" />
              <div className="min-w-0">
                <p className="truncate font-medium">{project.name}</p>
                <p className="text-xs text-muted-foreground">
                  {project.song?.length || 0} tracks
                  {project.created ? ` · ${project.created.slice(0, 10)}` : ""}
                </p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
