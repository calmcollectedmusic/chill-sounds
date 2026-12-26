import type { Metadata } from "next"
import { Bricolage_Grotesque, Figtree } from "next/font/google"
import Script from "next/script"
import { Suspense } from "react"

import { Analytics } from "@/components/analytics"
import { AppShell } from "@/components/app-shell"
import { GTM_ID } from "@/lib/analytics"

import "./globals.css"

const figtree = Figtree({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
})

const bricolage = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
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
    <html lang="en" className={`${figtree.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <AppShell>{children}</AppShell>
        <Script id="google-tag" strategy="beforeInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});gtag('js',new Date());`}
        </Script>
        <Script src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} strategy="afterInteractive" />
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      </body>
    </html>
  )
}
