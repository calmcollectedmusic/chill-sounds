import type { Metadata } from "next"

import { LoginForm } from "@/app/account/auth-forms"

export const metadata: Metadata = { title: "Log in" }

export default function AccountPage() {
  return <LoginForm />
}
