import type { Metadata } from "next"

import { PurchaseStatus } from "@/app/account/purchase/[session]/purchase-status"

export const metadata: Metadata = { title: "Subscription" }

export default async function PurchasePage({ params }: { params: Promise<{ session: string }> }) {
  const { session } = await params
  return <PurchaseStatus sessionId={session} />
}
