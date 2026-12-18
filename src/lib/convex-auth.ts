import { NextRequest, NextResponse } from "next/server"

export const SESSION_COOKIE = "cs_session"

export type PublicUser = {
  id: string
  text?: string
  email?: string
  first_name?: string
  plan?: number | string | null
  admin?: number | string | null
}

const convexUrl = () => process.env.NEXT_PUBLIC_CONVEX_URL || process.env.CONVEX_URL || ""

export function convexAuthEnabled() {
  return Boolean(convexUrl())
}

export async function callConvex<T>(kind: "query" | "mutation" | "action", path: string, args: Record<string, unknown>) {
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

export function sessionToken(request: NextRequest) {
  return request.cookies.get(SESSION_COOKIE)?.value || ""
}

export async function publicUser(request: NextRequest) {
  const token = sessionToken(request)
  if (!token || !convexAuthEnabled()) return null
  return callConvex<PublicUser | null>("query", "auth:publicSession", { token })
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  })
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  })
}
