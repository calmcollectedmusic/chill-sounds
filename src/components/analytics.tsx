"use client"

import { useEffect, useRef } from "react"
import { usePathname, useSearchParams } from "next/navigation"

import { trackPageView } from "@/lib/analytics"

export function Analytics() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const search = searchParams.toString()
  const landing = useRef(true)

  useEffect(() => {
    const skipPageView = landing.current
    landing.current = false
    trackPageView(pathname, search, skipPageView)
  }, [pathname, search])

  return null
}
