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
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setFailed(false)
    setReady(false)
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

  const direct = mediaKey(src) ? null : resolveMediaUrl(src)
  const url = failed ? null : signed || direct

  return (
    <span className={cn("relative block overflow-hidden bg-muted", className)}>
      {url ? (
        <img
          src={url}
          alt={alt}
          ref={(node) => {
            if (node?.complete && node.naturalWidth > 0) setReady(true)
          }}
          onLoad={() => setReady(true)}
          onError={() => {
            setFailed(true)
            setReady(false)
          }}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none",
            ready ? "opacity-100" : "opacity-0 motion-reduce:opacity-100",
          )}
        />
      ) : null}
    </span>
  )
}
