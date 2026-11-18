"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormEvent, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usePlayer } from "@/components/player/player-provider"
import { storedUtms, track } from "@/lib/analytics"

const SITE_KEY = "6LeRzagpAAAAADi4LFeuf4Aag3BXcpR1reU3FR5h"

export function AuthCard({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-5xl items-center gap-10 px-4 py-16 md:grid-cols-2">
      <div>
        <img src="/logo.svg" alt="" className="h-8" />
        <h1 className="mt-8 max-w-sm text-4xl font-semibold tracking-tight">
          Music for focus, film, and quiet rooms.
        </h1>
      </div>
      <div className="rounded-3xl border border-white/10 bg-card/80 p-6">
        <h2 className="text-2xl font-semibold">{title}</h2>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}

export function LoginForm() {
  const router = useRouter()
  const { refreshSession } = usePlayer()
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/session?action=login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        email: String(form.get("email") || ""),
        password: String(form.get("password") || ""),
        ...storedUtms(),
      }),
    })
    const data = (await response.json()) as { ok?: boolean; location?: string }
    setPending(false)
    if (!data.ok) {
      setError("That email or password was not accepted.")
      return
    }
    await refreshSession()
    track("login", { method: "email" })
    router.push("/")
    router.refresh()
  }

  return (
    <AuthCard title="Log in">
      <form className="grid gap-3" onSubmit={(event) => void submit(event)}>
        <Input name="email" type="email" placeholder="Email" required autoComplete="email" />
        <Input name="password" type="password" placeholder="Password" required autoComplete="current-password" />
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Log in"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        <Link href="/account/signup" className="text-foreground hover:text-primary">
          Sign up
        </Link>
        {" · "}
        <Link href="/account/reset" className="text-foreground hover:text-primary">
          Reset password
        </Link>
      </p>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Google sign-in still finishes on the current site. Stripe billing stays there until the next phase.
      </p>
      <a
        className="mt-2 inline-block text-sm text-primary"
        href="https://app.chillsounds.com/account"
      >
        Open the current account page
      </a>
    </AuthCard>
  )
}

export function SignupForm() {
  const [message, setMessage] = useState("")
  const [pending, setPending] = useState(false)
  const [createdEmail, setCreatedEmail] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setMessage("")
    const form = new FormData(event.currentTarget)
    const captcha = await recaptchaToken()
    const response = await fetch("/api/session?action=signup", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        first_name: String(form.get("first_name") || ""),
        last_name: String(form.get("last_name") || ""),
        email: String(form.get("email") || ""),
        password: String(form.get("password") || ""),
        work: String(form.get("work") || ""),
        captcha,
        ...storedUtms(),
      }),
    })
    const data = (await response.json()) as { ok?: boolean; emailed?: boolean; location?: string }
    setPending(false)
    if (data.ok || data.location?.includes("welcome")) {
      track("sign_up", { method: "email" })
      setCreatedEmail(String(form.get("email") || ""))
      setMessage(
        data.emailed === false
          ? "Account created, but the welcome email could not be sent."
          : "Account created. Check your email to confirm this address."
      )
      return
    }
    if (data.location?.includes("exists")) {
      setMessage("An account with that email already exists.")
      return
    }
    if (data.location?.includes("captcha")) {
      setMessage("The signup check did not pass. Try the current site if this keeps happening.")
      return
    }
    setMessage("Signup could not be completed.")
  }

  return (
    <AuthCard title="Sign up">
      <form className="grid gap-3" onSubmit={(event) => void submit(event)}>
        <div className="grid grid-cols-2 gap-2">
          <Input name="first_name" placeholder="First name" required />
          <Input name="last_name" placeholder="Last name" required />
        </div>
        <Input name="email" type="email" placeholder="Email" required />
        <Input name="password" type="password" placeholder="Password" required minLength={8} />
        <select
          name="work"
          className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
          defaultValue="Social Media Creator"
        >
          {[
            "Social Media Creator",
            "Filmmaker",
            "Podcaster",
            "Marketing Company",
            "Wedding Videographer",
            "Church Media",
            "Other",
          ].map((work) => (
            <option key={work}>{work}</option>
          ))}
        </select>
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        {createdEmail ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setPending(true)
              void fetch("/api/session?action=resend", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({ email: createdEmail }),
              })
                .then((response) => response.json())
                .then((data: { ok?: boolean; emailed?: boolean }) => {
                  setMessage(
                    data.ok && data.emailed !== false
                      ? "Sent again. Check your email to confirm this address."
                      : "The welcome email could not be sent again."
                  )
                })
                .catch(() => setMessage("The welcome email could not be sent again."))
                .finally(() => setPending(false))
            }}
          >
            Send the email again
          </Button>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create account"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        <Link href="/account" className="hover:text-primary">
          Already have an account
        </Link>
      </p>
    </AuthCard>
  )
}

export function SetPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [pending, setPending] = useState(false)

  return (
    <AuthCard title="New password">
      <form
        className="grid gap-3"
        onSubmit={async (event) => {
          event.preventDefault()
          setPending(true)
          setMessage("")
          const form = new FormData(event.currentTarget)
          const password = String(form.get("password") || "")
          const confirm = String(form.get("confirm") || "")
          if (password !== confirm) {
            setPending(false)
            setMessage("Those passwords don't match.")
            return
          }
          const response = await fetch("/api/session?action=set", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ token, password }),
          })
          const data = (await response.json()) as { ok?: boolean }
          setPending(false)
          if (!data.ok) {
            setMessage("This reset link is no longer valid.")
            return
          }
          router.push("/account")
        }}
      >
        <Input name="password" type="password" placeholder="New password" required minLength={8} autoComplete="new-password" />
        <Input name="confirm" type="password" placeholder="Confirm password" required minLength={8} autoComplete="new-password" />
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save password"}
        </Button>
      </form>
    </AuthCard>
  )
}

export function ResetForm() {
  const [message, setMessage] = useState("")
  const [pending, setPending] = useState(false)

  return (
    <AuthCard title="Reset password">
      <form
        className="grid gap-3"
        onSubmit={async (event) => {
          event.preventDefault()
          setPending(true)
          const form = new FormData(event.currentTarget)
          const response = await fetch("/api/session?action=reset", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ email: String(form.get("email") || ""), ...storedUtms() }),
          })
          const data = (await response.json()) as { ok?: boolean; emailed?: boolean }
          setPending(false)
          setMessage(
            data.ok && data.emailed !== false
              ? "If that email is on file, a reset link is on its way."
              : data.ok
                ? "We couldn't send that reset email. Try again in a minute."
                : "We could not start a reset for that email."
          )
        }}
      >
        <Input name="email" type="email" placeholder="Email" required />
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        <Button type="submit" disabled={pending}>
          Send reset link
        </Button>
      </form>
      <p className="mt-4 text-sm">
        <Link href="/account" className="text-muted-foreground hover:text-primary">
          Back to log in
        </Link>
      </p>
    </AuthCard>
  )
}

async function recaptchaToken() {
  if (typeof window === "undefined") return ""
  await loadRecaptcha()
  const client = window.grecaptcha?.enterprise
  if (!client) return ""
  await new Promise<void>((resolve) => client.ready(resolve))
  return client.execute(SITE_KEY, { action: "login" })
}

function loadRecaptcha() {
  if (window.grecaptcha?.enterprise) return Promise.resolve()
  return new Promise<void>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-recaptcha]")
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true })
      return
    }
    const script = document.createElement("script")
    script.src = `https://www.google.com/recaptcha/enterprise.js?render=${SITE_KEY}`
    script.async = true
    script.dataset.recaptcha = "true"
    script.onload = () => resolve()
    document.head.appendChild(script)
  })
}

declare global {
  interface Window {
    grecaptcha?: {
      enterprise: {
        ready: (callback: () => void) => void
        execute: (siteKey: string, options: { action: string }) => Promise<string>
      }
    }
  }
}
