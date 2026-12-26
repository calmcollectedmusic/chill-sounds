import { NextRequest, NextResponse } from "next/server"

import { publicUser } from "@/lib/convex-auth"
import { stripeConfigured, stripePrice, stripeRequest } from "@/lib/stripe"

function appOrigin(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "")
  if (configured) return configured
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  if (!host) return "https://chill-sounds.vercel.app"
  const proto = request.headers.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https")
  return `${proto}://${host}`
}

export async function POST(request: NextRequest) {
  const user = await publicUser(request)
  if (!user?.email) return NextResponse.json({ error: "Log in to subscribe" }, { status: 401 })
  if (!stripeConfigured()) return NextResponse.json({ error: "Stripe is not configured" }, { status: 503 })
  const body = (await request.json().catch(() => ({}))) as { plan?: string }
  const price = stripePrice(body.plan || "monthly")
  if (!price) return NextResponse.json({ error: "Choose monthly or yearly" }, { status: 400 })
  const origin = appOrigin(request)
  const existing = await stripeRequest<{ data?: Array<{ id?: string }> }>(
    `customers?email=${encodeURIComponent(user.email)}&limit=1`,
    undefined,
    "GET"
  )
  const customer = existing.data?.[0]?.id
  const session = await stripeRequest<{ url?: string }>("checkout/sessions", {
    success_url: `${origin}/account/purchase/{CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/account/billing`,
    mode: "subscription",
    "payment_method_types[0]": "card",
    "line_items[0][price]": price,
    "line_items[0][quantity]": "1",
    ...(customer ? { customer } : { customer_email: user.email }),
  })
  if (!session.url) return NextResponse.json({ error: "Stripe did not return a checkout link" }, { status: 502 })
  return NextResponse.json({ url: session.url })
}
