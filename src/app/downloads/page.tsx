import type { Metadata } from "next"

import { LibraryView } from "@/app/saved/library-view"

export const metadata: Metadata = { title: "Downloads" }

export default function DownloadsPage() {
  return (
    <LibraryView
      title="Downloads"
      source="song/getDownloads"
      empty="Tracks you download on a plan will be listed here."
    />
  )
}
