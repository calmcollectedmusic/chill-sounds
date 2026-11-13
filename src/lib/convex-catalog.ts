type SessionUser = { id?: string; text?: string; first_name?: string }

const convexUrl = () => process.env.NEXT_PUBLIC_CONVEX_URL || process.env.CONVEX_URL || ""

export function convexEnabled() {
  return Boolean(convexUrl())
}

async function callConvex<T>(kind: "query" | "mutation", path: string, args: Record<string, unknown>) {
  const response = await fetch(`${convexUrl()}/api/${kind}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, args }),
    cache: "no-store",
  })
  const payload = (await response.json()) as { status?: string; value?: T; errorMessage?: string }
  if (!response.ok || payload.status === "error") {
    throw new Error(payload.errorMessage || `Convex ${path} failed`)
  }
  return payload.value as T
}

export function usesConvex(path: string) {
  return (
    path.startsWith("crud/search/") ||
    path.startsWith("playlist/") ||
    path.startsWith("artist/page/") ||
    path.startsWith("song/get/") ||
    path.startsWith("song/like/") ||
    path === "song/getLikes" ||
    path === "song/getDownloads" ||
    path === "song/license" ||
    path.startsWith("project/") ||
    path === "crud/save/project"
  )
}

export async function convexCatalog<T>(path: string, body?: unknown, user?: SessionUser | null): Promise<T> {
  const parts = path.split("/")
  const userLegacyId = user?.id || ""
  const userName = user?.text || user?.first_name || ""
  const data = body && typeof body === "object" ? (body as Record<string, unknown>) : {}

  if (parts[0] === "crud" && parts[1] === "search") {
    return callConvex<T>("query", "catalog:search", {
      index: parts[2],
      max: Number(parts[3] || 40),
      page: Number(parts[4] || 0),
      direction: parts[5] || "desc",
      field: (parts[6] || "released").replaceAll("-", "."),
      query: body ?? {},
    })
  }
  if (parts[0] === "playlist" && parts[1] === "search" && parts[2] === "featured") {
    return callConvex<T>("query", "catalog:featuredPlaylists", { max: Number(parts[3] || 12) })
  }
  if (parts[0] === "playlist" && parts[1] === "get") {
    return callConvex<T>("query", "catalog:playlist", { id: decodeURIComponent(parts[2] || "") })
  }
  if (parts[0] === "playlist" && parts[1] === "playlist") {
    return callConvex<T>("query", "catalog:playlistSongs", { id: decodeURIComponent(parts[2] || "") })
  }
  if (parts[0] === "artist" && parts[1] === "page") {
    return callConvex<T>("query", "catalog:artistPage", { id: decodeURIComponent(parts[2] || "") })
  }
  if (parts[0] === "song" && parts[1] === "get") {
    return callConvex<T>("query", "catalog:songByPath", {
      artist: decodeURIComponent(parts[2] || ""),
      slug: decodeURIComponent(parts[3] || ""),
    })
  }
  if (path === "song/getLikes" || path === "song/getDownloads") {
    return callConvex<T>("query", "catalog:library", {
      userLegacyId,
      action: path.endsWith("Downloads") ? "download" : "like",
    })
  }
  if (parts[0] === "song" && parts[1] === "like") {
    return callConvex<T>("mutation", "catalog:toggleLike", {
      userLegacyId,
      userName,
      songId: decodeURIComponent(parts[2] || ""),
    })
  }
  if (path === "song/license") {
    const use = data.use && typeof data.use === "object" ? (data.use as { text?: string }).text : undefined
    return callConvex<T>("mutation", "catalog:license", {
      songId: data.song_id,
      songName: data.song_name,
      firstName: data.first_name || "",
      lastName: data.last_name || "",
      email: data.email || "",
      details: data.details,
      use,
    })
  }
  if (parts[0] === "project" && parts[1] === "search") {
    return callConvex<T>("query", "catalog:projects", { userLegacyId })
  }
  if (parts[0] === "project" && parts[1] === "get") {
    return callConvex<T>("query", "catalog:project", { userLegacyId, id: decodeURIComponent(parts[2] || "") })
  }
  if (parts[0] === "project" && parts[1] === "song_search") {
    return callConvex<T>("query", "catalog:projectSongs", { userLegacyId, id: decodeURIComponent(parts[2] || "") })
  }
  if (path === "project/addSong") {
    const song = data.song as { id?: string } | undefined
    return callConvex<T>("mutation", "catalog:addProjectSong", {
      userLegacyId,
      projectId: data.id,
      songId: song?.id || "",
    })
  }
  if (parts[0] === "project" && parts[1] === "removeSong") {
    return callConvex<T>("mutation", "catalog:removeProjectSong", {
      userLegacyId,
      projectId: decodeURIComponent(parts[2] || ""),
      songId: decodeURIComponent(parts[3] || ""),
    })
  }
  if (path === "crud/save/project") {
    return callConvex<T>("mutation", "catalog:saveProject", {
      userLegacyId,
      userName,
      name: String(data.name || ""),
      slug: data.slug,
      description: data.description,
    })
  }
  throw new Error(`No Convex catalog route for ${path}`)
}
