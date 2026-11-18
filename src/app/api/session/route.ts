import { NextRequest, NextResponse } from "next/server"

import { sendResetEmail, sendWelcomeEmail } from "@/lib/email"

const origin = () =>
  process.env.CATALOG_API_ORIGIN || "https://app.chillsounds.com"

function rewriteCookie(cookie: string, host: string) {
  let next = cookie.replace(/;?\s*Domain=[^;]*/i, "")
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    next = next.replace(/;?\s*Secure/gi, "")
  }
  return next
}

function appOrigin(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "")
  if (configured) return configured
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  if (!host) return origin()
  const proto = request.headers.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https")
  return `${proto}://${host}`
}

function safeToken(value: string) {
  return /^[a-zA-Z0-9]+$/.test(value) ? value : ""
}

function utmFields(form: URLSearchParams) {
  const fields: Record<string, string> = {}
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
    const value = form.get(key)
    if (value) fields[key] = value
  }
  return fields
}

type AuthPayload = {
  success?: number
  url?: string
  email?: string
  token?: string
  message?: string
}

async function callAuth(path: string, fields: Record<string, string>) {
  const upstream = await fetch(`${origin()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Requested-With": "XMLHttpRequest",
      Referer: `${origin()}/account/signup`,
    },
    body: new URLSearchParams(fields),
    redirect: "manual",
  })
  const data = (await upstream.json().catch(() => null)) as AuthPayload | null
  return { upstream, data }
}

function withCookies(request: NextRequest, upstream: Response, body: Record<string, unknown>) {
  const response = NextResponse.json(body)
  const host = request.headers.get("host") || ""
  for (const cookie of upstream.headers.getSetCookie()) {
    response.headers.append("set-cookie", rewriteCookie(cookie, host))
  }
  return response
}

async function forwardAuth(request: NextRequest, phpPath: string, body: string) {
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
  return withCookies(request, upstream, {
    ok: Boolean(location) && !location.includes("error"),
    location: location.startsWith(origin()) ? location.slice(origin().length) || "/" : location || "/",
  })
}

export async function POST(request: NextRequest) {
  const action = new URL(request.url).searchParams.get("action") || "login"
  const raw = await request.text()
  const form = new URLSearchParams(raw)
  const site = appOrigin(request)

  if (action === "signup") {
    const { upstream, data } = await callAuth("/api/auth/save", {
      first_name: form.get("first_name") || "",
      last_name: form.get("last_name") || "",
      email: form.get("email") || "",
      password: form.get("password") || "",
      work: form.get("work") || "",
      captcha: form.get("captcha") || "",
      skip_mail: "1",
      ...utmFields(form),
    })
    const url = data?.url || ""
    const ok = data?.success === 1 || (Boolean(url) && !url.includes("error"))
    let emailed = !data?.token
    if (ok && data?.token && data.email) {
      const sent = await sendWelcomeEmail(data.email, `${site}/account/verify/${data.token}`, site)
      emailed = sent.ok
    }
    return withCookies(request, upstream, {
      ok,
      emailed,
      location: url.startsWith(origin()) ? url.slice(origin().length) || "/" : url || "/",
    })
  }

  if (action === "reset") {
    const { upstream, data } = await callAuth("/api/auth/reset", {
      email: form.get("email") || "",
      skip_mail: "1",
      ...utmFields(form),
    })
    const url = data?.url || ""
    let emailed = !data?.token
    if (data?.token && data.email) {
      const sent = await sendResetEmail(data.email, `${site}/account/set/${data.token}`, site)
      emailed = sent.ok
    }
    return withCookies(request, upstream, {
      ok: Boolean(url) && !url.includes("error"),
      emailed,
      location: url || "/account/thankyou/reset",
    })
  }

  if (action === "resend") {
    const { upstream, data } = await callAuth("/api/auth/resend", {
      email: form.get("email") || "",
      skip_mail: "1",
    })
    const url = data?.url || ""
    let emailed = !data?.token
    if (data?.token && data.email) {
      const sent = await sendWelcomeEmail(data.email, `${site}/account/verify/${data.token}`, site)
      emailed = sent.ok
    }
    return withCookies(request, upstream, {
      ok: Boolean(url) && !url.includes("error"),
      emailed,
    })
  }

  if (action === "set") {
    const token = safeToken(form.get("token") || "")
    const password = form.get("password") || ""
    if (!token || password.length < 8) return NextResponse.json({ ok: false })
    const { upstream, data } = await callAuth("/api/auth/set", { token, password })
    return withCookies(request, upstream, { ok: data?.success === 1 })
  }

  return forwardAuth(request, "/api/auth/login?post=1", raw)
}
