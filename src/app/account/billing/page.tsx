import type { Metadata } from "next"

import { BillingForm } from "@/app/account/billing/billing-form"

export const metadata: Metadata = { title: "Subscription" }

export default function BillingPage() {
  return <BillingForm />
}
