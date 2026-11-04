import type { Metadata } from "next"
import { Outfit } from "next/font/google"

import { AppShell } from "@/components/app-shell"

import "./globals.css"

const outfit = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: {
    default: "Chill Sounds",
    template: "%s · Chill Sounds",
  },
  description: "A music player and library for focus, film, and quiet rooms.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
