export type TagRef = {
  id: string
  text: string
}

export type ArtistRef = {
  id: string
  text: string
  slug?: string
}

export type KeyRef = {
  id?: string
  text?: string
}

export type Song = {
  id: string
  name: string
  slug?: string
  mp3?: string | null
  wav?: string | null
  zip?: string | null
  image?: string | null
  thumb?: string | null
  length?: number | string | null
  bpm?: number | string | null
  vocal?: number | string | null
  key?: KeyRef | null
  label?: string | null
  released?: string | null
  explicit?: number | string | null
  permit_stream?: number | string | null
  permit_download?: number | string | null
  artist?: ArtistRef | null
  tags?: TagRef[] | null
  album?: { id?: string; text?: string; name?: string; slug?: string } | null
  active?: number | string | null
}

export type PlaylistSongRef = {
  id: string
  text?: string
  image?: string
}

export type Playlist = {
  id: string
  name: string
  slug?: string
  description?: string
  image?: string | null
  song?: PlaylistSongRef[] | null
  featured?: string | number | null
  category?: { id?: string; text?: string } | null
  active?: number | string | null
}

export type Taxonomy = {
  id: string
  name: string
  slug?: string
  image?: string | null
  featured?: string | number | null
  type?: string
  order?: number | string | null
  genre?: { id?: string; text?: string; name?: string } | null
}

export type Category = {
  id: string
  name: string
  active?: number | string | null
  playlist?: { id: string; text: string; image?: string }[]
}

export type Slide = {
  id: string
  name: string
  description?: string
  image?: string | null
  url?: string | null
  target?: string | null
  color_mode?: string | null
  block_mode?: string | null
  order?: number | null
  featured?: string | number | null
  active?: string | number | null
  options?: { id?: string; text?: string } | null
}

export type Artist = {
  id: string
  name: string
  slug?: string
  image?: string | null
  body?: string | null
  active?: number | string | null
}

export type Album = {
  id?: string
  name?: string
  image?: string | null
  songs?: Song[]
}

export type ArtistPage = {
  artist?: Artist
  albums?: Album[]
  error?: number | string
  message?: string
}

export type SearchResult<T> = {
  count?: number
  hits?: T[]
  error?: number | string
  message?: string
}

export type SessionUser = {
  id: string
  text?: string
  email?: string
  plan?: number | string | null
  admin?: number | string | null
  first_name?: string
}

export type Project = {
  id: string
  name: string
  description?: string
  image?: string | null
  created?: string
  song?: { id: string; text?: string; name?: string; image?: string }[]
  broadcast?: number | string
  error?: number | string
  message?: string
}

export type FeedItem = {
  id: string
  action?: string
  primary?: { id?: string; text?: string; type?: string }
}

export type CatalogIndex =
  | "song"
  | "album"
  | "artist"
  | "playlist"
  | "project"
  | "category"
  | "genre"
  | "mood"
  | "instrument"
  | "slide"
