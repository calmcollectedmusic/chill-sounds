import type { Metadata } from "next"
import Link from "next/link"

import { AuthCard } from "@/app/account/auth-forms"

export const metadata: Metadata = { title: "Email confirmed" }

export default async function ConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  return (
    <AuthCard title={error ? "Link expired" : "You're confirmed"}>
      {error ? (
        <p className="text-sm text-muted-foreground">
          This confirmation link has already been used.{" "}
          <Link href="/account" className="text-foreground hover:text-primary">
            Log in
          </Link>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Your email is confirmed.{" "}
          <Link href="/" className="text-foreground hover:text-primary">
            Start listening
          </Link>
        </p>
      )}
    </AuthCard>
  )
}
