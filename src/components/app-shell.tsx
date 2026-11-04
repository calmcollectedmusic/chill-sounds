"use client"

import { Suspense } from "react"

import { PlayerBar } from "@/components/player/player-bar"
import { PlayerProvider, usePlayer } from "@/components/player/player-provider"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Toaster } from "@/components/ui/sonner"

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <PlayerProvider>
      <div className="flex min-h-full flex-col">
        <Suspense fallback={<div className="h-16 border-b border-white/10" />}>
          <SiteHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <PlayerSpacer />
        <PlayerBar />
      </div>
      <Toaster theme="dark" />
    </PlayerProvider>
  )
}

function PlayerSpacer() {
  const { current } = usePlayer()
  if (!current) return null
  return <div className="h-28" />
}
