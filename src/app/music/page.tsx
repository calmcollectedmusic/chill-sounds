import type { Metadata } from "next"
import { Suspense } from "react"

import { MusicBrowser } from "@/app/music/music-browser"

export const metadata: Metadata = { title: "Music" }

export default function MusicPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string; name?: string }>
}) {
  return (
    <Suspense fallback={<div className="px-4 py-16 text-sm text-muted-foreground">Loading music…</div>}>
      <MusicPageInner searchParams={searchParams} />
    </Suspense>
  )
}

async function MusicPageInner({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string; name?: string }>
}) {
  const params = await searchParams
  return (
      <MusicBrowser
        key={`${params.q || ""}:${params.tag || ""}`}
        initialQuery={params.q || ""}
        initialTag={params.tag || ""}
        initialTagName={params.name || params.tag || ""}
      />
  )
}
