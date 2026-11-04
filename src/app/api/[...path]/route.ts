import { NextRequest, NextResponse } from "next/server"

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

async function proxy(request: NextRequest, path: string[]) {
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
