import type { Metadata } from "next"

import { SetPasswordForm } from "@/app/account/auth-forms"

export const metadata: Metadata = { title: "New password" }

export default async function SetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return <SetPasswordForm token={token} />
}
