import { NextRequest, NextResponse } from "next/server"

import { callConvex, publicUser } from "@/lib/convex-auth"
import { stripeConfigured, stripeRequest } from "@/lib/stripe"

type CheckoutSession = {
  status?: string
  payment_status?: string
  customer?: string | null
  subscription?: string | null
  customer_email?: string | null
  customer_details?: { email?: string | null } | null
}

export async function POST(request: NextRequest) {
  const user = await publicUser(request)
  if (!user?.email) return NextResponse.json({ ok: false, error: "Log in to finish checkout" }, { status: 401 })
  if (!stripeConfigured()) return NextResponse.json({ ok: false, error: "Stripe is not configured" }, { status: 503 })
  const body = (await request.json().catch(() => ({}))) as { sessionId?: string }
  const sessionId = String(body.sessionId || "")
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return NextResponse.json({ ok: false, error: "Checkout session is missing" }, { status: 400 })
  }
  const session = await stripeRequest<CheckoutSession>(`checkout/sessions/${sessionId}`, undefined, "GET")
  const email = (session.customer_details?.email || session.customer_email || "").trim().toLowerCase()
  const paid = session.status === "complete" && (session.payment_status === "paid" || session.payment_status === "no_payment_required")
  if (!paid || !session.customer || !session.subscription) {
    return NextResponse.json({ ok: false, error: "Checkout is not complete" }, { status: 409 })
  }
  if (email && email !== user.email.trim().toLowerCase()) {
    return NextResponse.json({ ok: false, error: "This checkout belongs to another account" }, { status: 403 })
  }
  const saved = await callConvex<{ ok?: boolean }>("mutation", "billing:apply", {
    secret: process.env.BILLING_SYNC_SECRET || "",
    email: user.email,
    stripeId: session.customer,
    subscriptionId: session.subscription,
    plan: 1,
  })
  if (!saved.ok) return NextResponse.json({ ok: false, error: "Account was not updated" }, { status: 404 })
  return NextResponse.json({ ok: true })
}
