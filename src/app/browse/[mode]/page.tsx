import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { Cover } from "@/components/cover"
import { searchCatalog } from "@/lib/catalog"
import type { Taxonomy } from "@/lib/types"

const modes = ["mood", "genre", "instrument"] as const
type Mode = (typeof modes)[number]
const modeLabel: Record<Mode, string> = {
  mood: "Moods",
  genre: "Genres",
  instrument: "Instruments",
}

function isMode(value: string): value is Mode {
  return modes.includes(value as Mode)
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ mode: string }>
}): Promise<Metadata> {
  const { mode } = await params
  const label = isMode(mode) ? modeLabel[mode] : "Browse"
  return { title: label[0].toUpperCase() + label.slice(1) }
}

export default function BrowsePage({
  params,
}: {
  params: Promise<{ mode: string }>
}) {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading browse…</p>}>
      <BrowseContent params={params} />
    </Suspense>
  )
}

async function BrowseContent({
  params,
}: {
  params: Promise<{ mode: string }>
}) {
  const { mode } = await params
  if (!isMode(mode)) notFound()

  const [featured, all] = await Promise.all([
    searchCatalog<Taxonomy>(mode, {
      max: 12,
      direction: "asc",
      field: "name.keyword",
      query: { and: [["featured", "=", "1"]] },
    }),
    searchCatalog<Taxonomy>(mode, {
      max: 1000,
      direction: "asc",
      field: "name.keyword",
    }),
  ])

  const hits = [...(all.hits || [])].sort((a, b) => a.name.localeCompare(b.name))
  const groups = groupTaxonomy(mode, hits)

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{modeLabel[mode]}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a {mode} to filter the catalog.
          </p>
        </div>
        <form action="/music" className="w-full max-w-xs">
          <input
            name="q"
            placeholder="Search songs"
            className="h-9 w-full rounded-lg border border-white/10 bg-white/5 px-3 text-sm outline-none focus:border-primary"
          />
        </form>
      </div>
      <div className="flex gap-2">
        {modes.map((item) => (
          <Link
            key={item}
            href={`/browse/${item}`}
            className={`rounded-full px-3 py-1 text-sm ${
              item === mode ? "bg-primary text-primary-foreground" : "bg-white/5 text-muted-foreground"
            }`}
          >
            {modeLabel[item]}
          </Link>
        ))}
      </div>

      {(featured.hits || []).length ? (
        <section>
          <h2 className="mb-4 text-lg font-medium">Featured</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(featured.hits || []).map((item) => (
              <TaxonomyCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      ) : null}

      {groups.length === 1 && !groups[0].title ? (
        <ul className="columns-1 gap-x-8 sm:columns-2 lg:columns-3">
          {groups[0].items.map((item) => (
            <li key={item.id} className="break-inside-avoid py-0.5">
              <Link href={tagHref(item)} className="text-sm text-foreground/80 hover:text-foreground">
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="columns-1 gap-8 sm:columns-2 lg:columns-3">
          {groups.map((group) => (
            <div key={group.title} className="mb-6 break-inside-avoid">
              {group.title ? <h3 className="mb-2 text-sm font-medium text-primary">{group.title}</h3> : null}
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <Link href={tagHref(item)} className="text-sm text-foreground/80 hover:text-foreground">
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

function tagHref(item: Taxonomy) {
  const id = item.slug || item.id
  return `/music?tag=${encodeURIComponent(id)}&name=${encodeURIComponent(item.name)}`
}

function TaxonomyCard({ item }: { item: Taxonomy }) {
  return (
    <Link href={tagHref(item)} className="group">
      <div className="aspect-square overflow-hidden rounded-2xl bg-card ring-1 ring-white/10">
        <Cover src={item.image} alt="" className="size-full transition duration-500 group-hover:scale-105" />
      </div>
      <p className="mt-2 truncate text-sm">{item.name}</p>
    </Link>
  )
}

function groupTaxonomy(mode: Mode, hits: Taxonomy[]) {
  if (mode !== "genre") return [{ title: "", items: hits }]
  const names = new Map(hits.map((item) => [item.id, item.name]))
  const grouped = new Map<string, Taxonomy[]>()
  const loose: Taxonomy[] = []
  for (const item of hits) {
    const parent = item.genre?.id
    if (!parent || !names.has(parent)) {
      loose.push(item)
      continue
    }
    const list = grouped.get(parent) || []
    list.push(item)
    grouped.set(parent, list)
  }
  const sections = [...grouped.entries()].map(([id, items]) => ({
    title: names.get(id) || "Genre",
    items,
  }))
  if (loose.length) sections.unshift({ title: sections.length ? "More" : "", items: loose })
  return sections.length ? sections : [{ title: "", items: hits }]
}
