import { NextRequest, NextResponse } from "next/server"

import { callConvex, clearSessionCookie, convexAuthEnabled, publicUser, sessionToken } from "@/lib/convex-auth"
import { convexCatalog, convexEnabled, usesConvex } from "@/lib/convex-catalog"
import { sendLicenseEmail } from "@/lib/email"
import { encodePhp } from "@/lib/php-form"

const origin = () =>
  process.env.CATALOG_API_ORIGIN || "https://app.chillsounds.com"

function rewriteCookie(cookie: string, host: string) {
  let next = cookie.replace(/;?\s*Domain=[^;]*/i, "")
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    next = next.replace(/;?\s*Secure/gi, "")
  }
  return next
}

async function sessionUser(request: NextRequest) {
  const user = await publicUser(request)
  return user?.id ? user : null
}

async function proxy(request: NextRequest, path: string[]) {
  const joined = path.join("/")
  if (joined === "control/config" && convexAuthEnabled()) {
    const user = await publicUser(request)
    return NextResponse.json({ user })
  }
  if (joined === "auth/logout" && convexAuthEnabled()) {
    const token = sessionToken(request)
    if (token) await callConvex("mutation", "auth:logout", { token })
    const response = NextResponse.json({ ok: true })
    clearSessionCookie(response)
    return response
  }
  if (joined === "song/license" && request.method === "POST") {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string
      first_name?: string
      last_name?: string
      song_name?: string
      details?: string
      use?: { text?: string }
      utm_source?: string
      utm_medium?: string
      utm_campaign?: string
      utm_term?: string
      utm_content?: string
    }
    const utm = [
      ["source", body.utm_source],
      ["medium", body.utm_medium],
      ["campaign", body.utm_campaign],
      ["term", body.utm_term],
      ["content", body.utm_content],
    ]
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([label, value]) => `${label}=${value}`)
      .join(", ")
    const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "")
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
    const proto = request.headers.get("x-forwarded-proto") || (host?.startsWith("localhost") ? "http" : "https")
    const site = configured || (host ? `${proto}://${host}` : origin())
    const sent = await sendLicenseEmail({
      email: String(body.email || ""),
      firstName: String(body.first_name || ""),
      lastName: String(body.last_name || ""),
      songName: String(body.song_name || ""),
      use: body.use?.text,
      details: body.details,
      site,
      utm,
    })
    if (convexEnabled()) {
      const value = await convexCatalog(joined, body, null)
      return NextResponse.json({ ...(value && typeof value === "object" ? value : {}), emailed: sent.ok })
    }
    return NextResponse.json({ ok: sent.ok })
  }
  if (convexEnabled() && usesConvex(joined)) {
    const body =
      request.method === "GET" || request.method === "HEAD"
        ? {}
        : await request.json().catch(() => ({}))
    const needsUser = joined.startsWith("project/") || joined.startsWith("song/getLikes") || joined.startsWith("song/getDownloads") || joined.startsWith("song/like/") || joined === "crud/save/project"
    const user = needsUser ? await sessionUser(request) : null
    const value = await convexCatalog(joined, body, user)
    return NextResponse.json(value ?? {})
  }

  const incoming = new URL(request.url)
  const target = `${origin()}/api/${path.join("/")}${incoming.search}`
  const headers = new Headers()
  headers.set("X-Requested-With", "XMLHttpRequest")
  headers.set("Referer", `${origin()}/`)
  const cookie = request.headers.get("cookie")
  if (cookie) headers.set("cookie", cookie)

  let body: BodyInit | undefined
  if (request.method !== "GET" && request.method !== "HEAD") {
    const contentType = request.headers.get("content-type") || ""
    if (contentType.includes("application/json")) {
      const json = await request.json().catch(() => ({}))
      body = encodePhp(json)
      headers.set("Content-Type", "application/x-www-form-urlencoded")
    } else {
      body = await request.arrayBuffer()
      if (contentType) headers.set("Content-Type", contentType)
    }
  }

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body,
    redirect: "manual",
  })

  const outgoing = new Headers()
  const type = upstream.headers.get("content-type")
  if (type) outgoing.set("content-type", type)
  const disposition = upstream.headers.get("content-disposition")
  if (disposition) outgoing.set("content-disposition", disposition)
  const location = upstream.headers.get("location")
  if (location) {
    outgoing.set(
      "location",
      location.startsWith(origin()) ? location.slice(origin().length) || "/" : location
    )
  }
  const host = request.headers.get("host") || ""
  for (const setCookie of upstream.headers.getSetCookie()) {
    outgoing.append("set-cookie", rewriteCookie(setCookie, host))
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: outgoing,
  })
}

type RouteContext = { params: Promise<{ path: string[] }> }

export async function GET(request: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return proxy(request, path)
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return proxy(request, path)
}
