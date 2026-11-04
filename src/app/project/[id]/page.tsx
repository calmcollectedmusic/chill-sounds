import type { Metadata } from "next"
import { Suspense } from "react"

import { ProjectView } from "@/app/project/[id]/project-view"

export const metadata: Metadata = { title: "Project" }

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading project…</p>}>
      <ProjectContent params={params} />
    </Suspense>
  )
}

async function ProjectContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ProjectView id={id} />
}
