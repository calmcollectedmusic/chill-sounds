"use client"

import { useEffect, useMemo, useState } from "react"

import { TrackTable } from "@/components/track-table"
import { Button } from "@/components/ui/button"
import { searchClient } from "@/lib/catalog-client"
import { MUSICAL_KEYS } from "@/lib/keys"
import type { Song, Taxonomy } from "@/lib/types"

type Tag = { id: string; name: string }
type FilterName = "genre" | "mood" | "instrument"

const sorts = [
  { id: "newest", label: "Newest", direction: "desc", field: "released" },
  { id: "az", label: "A to Z", direction: "asc", field: "name.keyword" },
  { id: "za", label: "Z to A", direction: "desc", field: "name.keyword" },
  { id: "short", label: "Shortest", direction: "asc", field: "length" },
  { id: "long", label: "Longest", direction: "desc", field: "length" },
] as const

export function MusicBrowser({
  initialQuery,
  initialTag,
  initialTagName,
}: {
  initialQuery: string
  initialTag: string
  initialTagName: string
}) {
  const [text, setText] = useState(initialQuery)
  const [query, setQuery] = useState(initialQuery)
  const [tags, setTags] = useState<Tag[]>(
    initialTag ? [{ id: initialTag, name: initialTagName || initialTag }] : []
  )
  const [panel, setPanel] = useState<FilterName | "advanced" | null>("genre")
  const [lists, setLists] = useState<Record<FilterName, Taxonomy[]>>({
    genre: [],
    mood: [],
    instrument: [],
  })
  const [keys, setKeys] = useState<string[]>([])
  const [bpm, setBpm] = useState({ min: 0, max: 300 })
  const [vocal, setVocal] = useState<"all" | "vocals" | "instrumental">("all")
  const [sort, setSort] = useState<(typeof sorts)[number]["id"]>("newest")
  const [songs, setSongs] = useState<Song[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    void Promise.all(
      (["genre", "mood", "instrument"] as const).map((index) =>
        searchClient<Taxonomy>(index, { max: 1000, direction: "asc", field: "name.keyword" })
      )
    )
      .then(([genre, mood, instrument]) => {
        if (cancelled) return
        setLists({
          genre: genre.hits || [],
          mood: mood.hits || [],
          instrument: instrument.hits || [],
        })
      })
      .catch(() => {
        if (!cancelled) setError("Filters could not be loaded.")
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(text.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [text])

  const body = useMemo(() => {
    const and: unknown[] = []
    const or: unknown[] = []
    for (const tag of tags) and.push(["tags.id", "=", tag.id])
    for (const key of keys) or.push(["key.id", "=", key])
    if (bpm.min > 0) and.push(["bpm", ">=", bpm.min])
    if (bpm.max < 300) and.push(["bpm", "<=", bpm.max])
    if (vocal === "vocals") and.push(["vocal", "=", 1])
    if (vocal === "instrumental") and.push(["vocal", "=", 0])
    const next: Record<string, unknown> = {}
    if (and.length) next.and = and
    if (or.length) next.or = or
    if (query) next.query = query
    return next
  }, [bpm.max, bpm.min, keys, query, tags, vocal])

  useEffect(() => {
    let cancelled = false
    const chosen = sorts.find((item) => item.id === sort) || sorts[0]
    void searchClient<Song>("song", {
      max: 40,
      page: 0,
      direction: chosen.direction,
      field: chosen.field,
      query: body,
    })
      .then((result) => {
        if (cancelled) return
        setSongs(result.hits || [])
        setCount(result.count || 0)
        setPage(0)
        setError(result.message || "")
        setLoading(false)
      })
      .catch(() => {
        if (!cancelled) {
          setError("The catalog search failed.")
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [body, sort])

  const loadMore = async () => {
    const nextPage = page + 1
    const chosen = sorts.find((item) => item.id === sort) || sorts[0]
    const result = await searchClient<Song>("song", {
      max: 40,
      page: nextPage,
      direction: chosen.direction,
      field: chosen.field,
      query: body,
    })
    setSongs((current) => [...current, ...(result.hits || [])])
    setPage(nextPage)
  }

  const toggleTag = (item: Taxonomy) => {
    const id = item.slug || item.id
    setTags((current) =>
      current.some((tag) => tag.id === id)
        ? current.filter((tag) => tag.id !== id)
        : [...current, { id, name: item.name }]
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-card p-1">
          {(["genre", "mood", "instrument", "advanced"] as const).map((item) => (
            <button
              key={item}
              className={`rounded-xl px-0.5 py-1.5 text-center text-[11px] leading-4 whitespace-nowrap ${
                panel === item ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setPanel((current) => (current === item ? null : item))}
            >
              {item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
        {panel && panel !== "advanced" ? (
          <div className="max-h-80 space-y-1 overflow-auto rounded-2xl border border-border bg-card p-2">
            {lists[panel].map((item) => {
              const id = item.slug || item.id
              const active = tags.some((tag) => tag.id === id)
              return (
                <button
                  key={item.id}
                  className={`block w-full rounded-lg px-2 py-1.5 text-left text-sm ${
                    active ? "bg-primary/20 text-primary" : "hover:bg-accent"
                  }`}
                  onClick={() => toggleTag(item)}
                >
                  {item.name}
                </button>
              )
            })}
          </div>
        ) : null}
        {panel === "advanced" ? (
          <div className="space-y-4 rounded-2xl border border-border bg-card p-3">
            <label className="block text-xs tracking-wide text-muted-foreground uppercase">
              BPM {bpm.min}–{bpm.max}
              <span className="mt-2 flex gap-2">
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={bpm.min}
                  onChange={(event) => setBpm((current) => ({ ...current, min: Number(event.target.value) }))}
                  className="h-8 w-full rounded-lg border border-border bg-transparent px-2 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={bpm.max}
                  onChange={(event) => setBpm((current) => ({ ...current, max: Number(event.target.value) }))}
                  className="h-8 w-full rounded-lg border border-border bg-transparent px-2 text-sm"
                />
              </span>
            </label>
            <div className="flex gap-2">
              {(["all", "vocals", "instrumental"] as const).map((item) => (
                <button
                  key={item}
                  className={`rounded-full px-2 py-1 text-xs capitalize ${
                    vocal === item ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                  }`}
                  onClick={() => setVocal(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            {(["Major", "Minor"] as const).map((group) => (
              <div key={group}>
                <p className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">{group}</p>
                <div className="grid grid-cols-4 gap-1">
                  {MUSICAL_KEYS.filter((key) => key.group === group).map((key) => {
                    const active = keys.includes(key.id)
                    return (
                      <button
                        key={key.id}
                        className={`rounded-full py-1 text-xs ${active ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
                        onClick={() =>
                          setKeys((current) =>
                            current.includes(key.id)
                              ? current.filter((id) => id !== key.id)
                              : [...current, key.id]
                          )
                        }
                      >
                        {key.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </aside>
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Song, artist, or mood"
            className="h-11 min-w-52 flex-1 rounded-full border border-border bg-card px-4 text-sm outline-none focus:border-primary"
          />
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as (typeof sorts)[number]["id"])}
            className="h-11 rounded-full border border-border bg-card px-4 text-sm"
          >
            {sorts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        {tags.length ? (
          <div className="mb-4 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag.id}
                className="rounded-full bg-primary/15 px-3 py-1 text-xs text-primary"
                onClick={() => setTags((current) => current.filter((item) => item.id !== tag.id))}
              >
                {tag.name} ×
              </button>
            ))}
          </div>
        ) : null}
        <p className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">
          {loading ? "Searching" : `${count.toLocaleString()} tracks`}
        </p>
        {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
        {loading && songs.length === 0 ? (
          <p className="py-10 text-sm text-muted-foreground">Searching the catalog…</p>
        ) : (
          <TrackTable songs={songs} />
        )}
        {songs.length < count ? (
          <Button variant="outline" className="mt-4" onClick={() => void loadMore()}>
            Load more
          </Button>
        ) : null}
      </section>
    </div>
  )
}
