"use client"

import { useEffect, useState } from "react"

import { mediaKey, resolveMediaUrl, signedMediaUrl } from "@/lib/storage"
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
  const [signed, setSigned] = useState<string | null>(null)

  useEffect(() => {
    const key = mediaKey(src)
    if (!key) {
      setSigned(null)
      return
    }
    let cancelled = false
    void signedMediaUrl(src)
      .then((url) => {
        if (!cancelled) setSigned(url)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [src])

  const url = failed ? "/cover.svg" : signed || (mediaKey(src) ? "/cover.svg" : resolveMediaUrl(src) || "/cover.svg")
  return (
    <img
      src={url}
      alt={alt}
      className={cn("bg-muted object-cover", className)}
      onError={() => setFailed(true)}
    />
  )
}
