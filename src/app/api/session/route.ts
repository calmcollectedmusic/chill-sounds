import { NextRequest, NextResponse } from "next/server"

import { callConvex, setSessionCookie } from "@/lib/convex-auth"
import { sendResetEmail, sendWelcomeEmail } from "@/lib/email"

function appOrigin(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "")
  if (configured) return configured
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  if (!host) return "https://chill-sounds.vercel.app"
  const proto = request.headers.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https")
  return `${proto}://${host}`
}

function safeToken(value: string) {
  return /^[a-zA-Z0-9]+$/.test(value) ? value : ""
}

export async function POST(request: NextRequest) {
  try {
    return await handleSession(request)
  } catch {
    return NextResponse.json({ ok: false })
  }
}

async function handleSession(request: NextRequest) {
  const action = new URL(request.url).searchParams.get("action") || "login"
  const form = new URLSearchParams(await request.text())
  const site = appOrigin(request)

  if (action === "signup") {
    const created = await callConvex<{ error?: string; email?: string; token?: string }>("action", "authNode:signUp", {
      email: form.get("email") || "",
      password: form.get("password") || "",
      firstName: form.get("first_name") || "",
      lastName: form.get("last_name") || "",
      work: form.get("work") || "",
    })
    if (created.error === "exists") {
      return NextResponse.json({ ok: false, location: "/account/signup?error=exists" })
    }
    if (!created.token || !created.email) return NextResponse.json({ ok: false })
    const sent = await sendWelcomeEmail(created.email, `${site}/account/verify/${created.token}`, site)
    return NextResponse.json({ ok: true, emailed: sent.ok, location: "/account/welcome" })
  }

  if (action === "reset") {
    const issued = await callConvex<{ email?: string; token?: string }>("action", "authNode:requestReset", {
      email: form.get("email") || "",
    })
    let emailed = true
    if (issued.token && issued.email) {
      const sent = await sendResetEmail(issued.email, `${site}/account/set/${issued.token}`, site)
      emailed = sent.ok
    }
    return NextResponse.json({ ok: true, emailed, location: "/account/thankyou/reset" })
  }

  if (action === "resend") {
    const issued = await callConvex<{ email?: string; token?: string }>("action", "authNode:resendVerify", {
      email: form.get("email") || "",
    })
    let emailed = true
    if (issued.token && issued.email) {
      const sent = await sendWelcomeEmail(issued.email, `${site}/account/verify/${issued.token}`, site)
      emailed = sent.ok
    }
    return NextResponse.json({ ok: Boolean(issued.token), emailed })
  }

  if (action === "set") {
    const token = safeToken(form.get("token") || "")
    const password = form.get("password") || ""
    if (!token || password.length < 8) return NextResponse.json({ ok: false })
    const result = await callConvex<{ ok: boolean }>("action", "authNode:setPassword", { token, password })
    return NextResponse.json({ ok: result.ok })
  }

  const signedIn = await callConvex<{ error?: string; token?: string }>("action", "authNode:signIn", {
    email: form.get("email") || "",
    password: form.get("password") || "",
  })
  if (!signedIn.token) return NextResponse.json({ ok: false })
  const response = NextResponse.json({ ok: true, location: "/" })
  setSessionCookie(response, signedIn.token)
  return response
}
