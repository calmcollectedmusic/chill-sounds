"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { AuthCard } from "@/app/account/auth-forms"
import { Button } from "@/components/ui/button"
import { usePlayer } from "@/components/player/player-provider"

export function PurchaseStatus({ sessionId }: { sessionId: string }) {
  const { user, ready, refreshSession } = usePlayer()
  const [message, setMessage] = useState("Confirming your subscription…")
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!ready) return
    if (!user) {
      setMessage("Log in to finish activating this subscription.")
      return
    }
    let cancelled = false
    void fetch("/api/stripe/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    })
      .then((response) => response.json())
      .then(async (data: { ok?: boolean; error?: string }) => {
        if (cancelled) return
        if (!data.ok) {
          setMessage(data.error || "The subscription could not be confirmed.")
          return
        }
        await refreshSession()
        if (!cancelled) {
          setDone(true)
          setMessage("Your subscription is active.")
        }
      })
      .catch(() => {
        if (!cancelled) setMessage("The subscription could not be confirmed.")
      })
    return () => {
      cancelled = true
    }
  }, [ready, refreshSession, sessionId, user])

  return (
    <AuthCard title={done ? "Thank you" : "Subscription"}>
      <p className="text-sm text-muted-foreground">{message}</p>
      <div className="mt-4">
        {!user && ready ? (
          <Button render={<Link href="/account" />}>Log in</Button>
        ) : (
          <Button render={<Link href="/music" />}>Open the catalog</Button>
        )}
      </div>
    </AuthCard>
  )
}
