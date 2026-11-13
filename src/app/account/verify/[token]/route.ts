import { NextRequest, NextResponse } from "next/server"

const origin = () => process.env.CATALOG_API_ORIGIN || "https://app.chillsounds.com"

export async function GET(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params
  const failed = new URL("/account/confirmed?error=1", request.url)
  if (!/^[a-zA-Z0-9]+$/.test(token)) return NextResponse.redirect(failed)

  const upstream = await fetch(`${origin()}/api/auth/verify/${token}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Requested-With": "XMLHttpRequest",
      Referer: `${origin()}/account/signup`,
    },
    redirect: "manual",
  })
  const data = (await upstream.json().catch(() => null)) as { success?: number } | null
  const destination = new URL(data?.success === 1 ? "/account/confirmed" : "/account/confirmed?error=1", request.url)
  const response = NextResponse.redirect(destination)
  const host = request.headers.get("host") || ""
  for (const cookie of upstream.headers.getSetCookie()) {
    let next = cookie.replace(/;?\s*Domain=[^;]*/i, "")
    if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
      next = next.replace(/;?\s*Secure/gi, "")
    }
    response.headers.append("set-cookie", next)
  }
  return response
}
