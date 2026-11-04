import type { Metadata } from "next"

import { ArtistSearch } from "@/app/artists/artist-search"

export const metadata: Metadata = { title: "Artists" }

export default function ArtistsPage() {
  return <ArtistSearch />
}
