import { NextRequest, NextResponse } from "next/server"

import { hasPlan } from "@/lib/format"
import { getPresignedFileUrl } from "@/lib/s3"

const origin = () => process.env.CATALOG_API_ORIGIN || "https://app.chillsounds.com"

function safeKey(value: string | null) {
  if (!value) return null
  let key = value.trim()
  try {
    key = decodeURIComponent(key)
  } catch {
    return null
  }
  if (!key || key.includes("..") || key.startsWith("/") || key.includes("\\") || key.includes("://")) return null
  return key
}

function isStream(key: string) {
  if (key.endsWith(".zip") || key.endsWith(".wav")) return false
  return key.startsWith("audio/") || key.startsWith("mp3/") || key.startsWith("images/") || key.startsWith("calm/images/") || key.startsWith("objects/")
}

async function subscriber(request: NextRequest) {
  const response = await fetch(`${origin()}/api/control/config`, {
    method: "POST",
    headers: {
      cookie: request.headers.get("cookie") || "",
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Requested-With": "XMLHttpRequest",
      Referer: `${origin()}/`,
    },
  })
  const data = (await response.json().catch(() => null)) as { user?: { plan?: number | string | null } } | null
  return hasPlan(data?.user?.plan)
}

export async function GET(request: NextRequest) {
  const key = safeKey(new URL(request.url).searchParams.get("key"))
  if (!key) return NextResponse.json({ error: "Missing file key" }, { status: 400 })
  if (!isStream(key)) {
    const allowed = await subscriber(request)
    if (!allowed) return NextResponse.json({ error: "A subscription unlocks this file" }, { status: 401 })
  }

  try {
    const url = await getPresignedFileUrl(key, 60 * 60)
    return NextResponse.json({ url })
  } catch (error) {
    console.error("Error generating pre-signed URL:", error)
    return NextResponse.json({ error: "Could not prepare that file" }, { status: 500 })
  }
}
