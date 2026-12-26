"use client"

import { Suspense } from "react"

import { PlayerBar } from "@/components/player/player-bar"
import { PlayerProvider, usePlayer } from "@/components/player/player-provider"
import { SiteFooter } from "@/components/site-footer"
import { SiteFrame } from "@/components/site-header"
import { Toaster } from "@/components/ui/sonner"

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <PlayerProvider>
      <Suspense fallback={<div className="min-h-screen bg-background" />}>
        <SiteFrame>
          <main className="flex-1 px-4 py-6 md:px-10 md:py-8">{children}</main>
          <SiteFooter />
          <PlayerSpacer />
        </SiteFrame>
      </Suspense>
      <PlayerBar />
      <Toaster theme="dark" />
    </PlayerProvider>
  )
}

function PlayerSpacer() {
  const { current } = usePlayer()
  if (!current) return null
  return <div className="h-28" />
}
