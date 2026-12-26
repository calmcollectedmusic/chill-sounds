"use client"

import Link from "next/link"
import { useState } from "react"

import { AuthCard } from "@/app/account/auth-forms"
import { Button } from "@/components/ui/button"
import { usePlayer } from "@/components/player/player-provider"
import { hasPlan } from "@/lib/format"

export function BillingForm() {
  const { user, ready } = usePlayer()
  const [yearly, setYearly] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const subscribed = hasPlan(user?.plan)

  const checkout = async () => {
    setPending(true)
    setError("")
    const response = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: yearly ? "yearly" : "monthly" }),
    })
    const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string }
    if (!response.ok || !data.url) {
      setPending(false)
      setError(data.error || "Checkout could not start.")
      return
    }
    window.location.href = data.url
  }

  return (
    <AuthCard title="Subscription">
      {!ready ? (
        <p className="text-sm text-muted-foreground">Checking your account…</p>
      ) : !user ? (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">Log in to start a subscription.</p>
          <Button render={<Link href="/account" />} className="w-full">
            Log in
          </Button>
          <Button variant="outline" render={<Link href="/account/signup" />} className="w-full">
            Sign up
          </Button>
        </div>
      ) : subscribed ? (
        <p className="text-sm text-muted-foreground">This account already has an active plan.</p>
      ) : (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`rounded-2xl border px-3 py-4 text-left ${yearly ? "border-border" : "border-primary bg-primary/10"}`}
              onClick={() => setYearly(false)}
            >
              <span className="block text-sm font-semibold">Monthly</span>
              <span className="mt-1 block text-sm text-muted-foreground">$15/mo</span>
            </button>
            <button
              type="button"
              className={`rounded-2xl border px-3 py-4 text-left ${yearly ? "border-primary bg-primary/10" : "border-border"}`}
              onClick={() => setYearly(true)}
            >
              <span className="block text-sm font-semibold">Yearly</span>
              <span className="mt-1 block text-sm text-muted-foreground">$150/yr</span>
            </button>
          </div>
          <ul className="grid gap-1 text-sm text-muted-foreground">
            <li>YouTube</li>
            <li>Social platforms</li>
            <li>Podcasts</li>
            <li>Wedding videographers</li>
            <li>Small business use</li>
            <li>Non profits</li>
          </ul>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button className="w-full" disabled={pending} onClick={() => void checkout()}>
            {pending ? "Opening checkout…" : "Checkout"}
          </Button>
        </div>
      )}
    </AuthCard>
  )
}
