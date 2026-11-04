import type { Metadata } from "next"

import { ResetForm } from "@/app/account/auth-forms"

export const metadata: Metadata = { title: "Reset password" }

export default function ResetPage() {
  return <ResetForm />
}
