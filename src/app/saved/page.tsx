import type { Metadata } from "next"

import { LibraryView } from "@/app/saved/library-view"

export const metadata: Metadata = { title: "Saved songs" }

export default function SavedPage() {
  return (
    <LibraryView
      title="Saved songs"
      source="song/getLikes"
      empty="Songs you save with the heart will show up here."
    />
  )
}
