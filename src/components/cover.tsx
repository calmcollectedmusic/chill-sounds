"use client"

import { useState } from "react"

import { resolveMediaUrl } from "@/lib/storage"
import { cn } from "@/lib/utils"

export function Cover({
  src,
  alt,
  className,
}: {
  src?: string | null
  alt: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const url = failed ? "/cover.svg" : resolveMediaUrl(src) || "/cover.svg"
  return (
    <img
      src={url}
      alt={alt}
      className={cn("bg-muted object-cover", className)}
      onError={() => setFailed(true)}
    />
  )
}
