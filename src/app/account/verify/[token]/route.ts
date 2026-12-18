import { NextRequest, NextResponse } from "next/server"

import { callConvex, setSessionCookie } from "@/lib/convex-auth"

export async function GET(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params
  const failed = new URL("/account/confirmed?error=1", request.url)
  if (!/^[a-zA-Z0-9]+$/.test(token)) return NextResponse.redirect(failed)

  const verified = await callConvex<{ token?: string }>("action", "authNode:verifyAccount", { token })
  const destination = new URL(verified.token ? "/account/confirmed" : "/account/confirmed?error=1", request.url)
  const response = NextResponse.redirect(destination)
  if (verified.token) setSessionCookie(response, verified.token)
  return response
}
