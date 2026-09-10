import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { cookies } from "next/headers"
import "./globals.css"
import { AuthProvider } from "@/contexts/auth-context"
import { Toaster } from "@/components/ui/toaster"
import { CF_LANG_BOOTSTRAP_SCRIPT, parseCfLang } from "@/lib/cf-locale"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Central Fleet Customer Portal",
  description: "Trusted Transport - Vehicle Shipping Made Simple",
  generator: "v0.dev",
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const lang = parseCfLang(cookieStore.get("cf_lang")?.value) || "en"

  return (
    <html lang={lang === "fr" ? "fr-CA" : "en-CA"} data-cf-lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: CF_LANG_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className={inter.className}>
        <AuthProvider>{children}</AuthProvider>
        <Toaster />
      </body>
    </html>
  )
}
