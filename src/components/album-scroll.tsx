"use client"

import { useEffect } from "react"

export function AlbumScroll() {
  useEffect(() => {
    const scroll = () => {
      const id = decodeURIComponent(window.location.hash.replace(/^#/, ""))
      if (!id) return
      document.getElementById(id)?.scrollIntoView({ block: "start" })
    }
    scroll()
    window.addEventListener("hashchange", scroll)
    return () => window.removeEventListener("hashchange", scroll)
  }, [])
  return null
}
