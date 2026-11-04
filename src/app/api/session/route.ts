import { NextRequest, NextResponse } from "next/server"

const origin = () =>
  process.env.CATALOG_API_ORIGIN || "https://app.chillsounds.com"

function rewriteCookie(cookie: string, host: string) {
  let next = cookie.replace(/;?\s*Domain=[^;]*/i, "")
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    next = next.replace(/;?\s*Secure/gi, "")
  }
  return next
}

async function forwardAuth(request: NextRequest, phpPath: string) {
  const body = await request.text()
  const upstream = await fetch(`${origin()}${phpPath}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Requested-With": "XMLHttpRequest",
      Referer: `${origin()}/account/signup`,
    },
    body,
    redirect: "manual",
  })

  const location = upstream.headers.get("location") || ""
  const response = NextResponse.json({
    ok: Boolean(location) && !location.includes("error"),
    location: location.startsWith(origin())
      ? location.slice(origin().length) || "/"
      : location || "/",
  })
  const host = request.headers.get("host") || ""
  for (const cookie of upstream.headers.getSetCookie()) {
    response.headers.append("set-cookie", rewriteCookie(cookie, host))
  }
  return response
}

export async function POST(request: NextRequest) {
  const action = new URL(request.url).searchParams.get("action") || "login"
  if (action === "reset") return forwardAuth(request, "/api/auth/reset?post=1")
  if (action === "signup") return forwardAuth(request, "/api/auth/save?post=1")
  return forwardAuth(request, "/api/auth/login?post=1")
}
