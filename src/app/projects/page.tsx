import type { Metadata } from "next"

import { ProjectsView } from "@/app/projects/projects-view"

export const metadata: Metadata = { title: "Projects" }

export default function ProjectsPage() {
  return <ProjectsView />
}
