import { createHmac, timingSafeEqual } from "crypto"
import { NextRequest, NextResponse } from "next/server"

import { callConvex } from "@/lib/convex-auth"
import { stripeRequest } from "@/lib/stripe"

function signed(payload: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map((part) => part.split("=")))
  const timestamp = parts.t
  const signature = parts.v1
  if (!timestamp || !signature) return false
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex")
  const left = Buffer.from(signature)
  const right = Buffer.from(expected)
  return left.length === right.length && timingSafeEqual(left, right)
}

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const sync = process.env.BILLING_SYNC_SECRET
  if (!secret || !sync) return NextResponse.json({ error: "Stripe webhook is not configured" }, { status: 503 })
  const payload = await request.text()
  const header = request.headers.get("stripe-signature") || ""
  if (!signed(payload, header, secret)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  const event = JSON.parse(payload) as {
    type?: string
    data?: { object?: { customer?: string; id?: string; status?: string } }
  }
  const customerId = event.data?.object?.customer
  if (!customerId) return NextResponse.json({ ok: true })
  const customer = await stripeRequest<{ email?: string }>(`customers/${customerId}`, undefined, "GET")
  if (event.type === "customer.subscription.deleted" || event.data?.object?.status === "canceled") {
    await callConvex("mutation", "billing:apply", {
      secret: sync,
      email: customer.email || "",
      stripeId: customerId,
      plan: 0,
    })
  }
  if (event.type === "checkout.session.completed" || event.type === "customer.subscription.created") {
    await callConvex("mutation", "billing:apply", {
      secret: sync,
      email: customer.email || "",
      stripeId: customerId,
      subscriptionId: event.type === "customer.subscription.created" ? event.data?.object?.id || "" : "",
      plan: 1,
    })
  }
  return NextResponse.json({ ok: true })
}
