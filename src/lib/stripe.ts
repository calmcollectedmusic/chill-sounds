const prices = {
  monthly: process.env.STRIPE_PRICE_MONTHLY || "price_1KVfV1FWVZAnhg7F1hYGxLUJ",
  yearly: process.env.STRIPE_PRICE_YEARLY || "price_1KVfV1FWVZAnhg7FnmcEPN9g",
}

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.BILLING_SYNC_SECRET)
}

export function stripePrice(plan: string) {
  if (plan === "yearly") return prices.yearly
  if (plan === "monthly") return prices.monthly
  return ""
}

export async function stripeRequest<T>(path: string, params?: Record<string, string>, method = "POST") {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("Stripe is not configured")
  const body = params ? new URLSearchParams(params) : undefined
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body,
    cache: "no-store",
  })
  const data = (await response.json()) as T & { error?: { message?: string } }
  if (!response.ok) throw new Error(data.error?.message || "Stripe request failed")
  return data
}
