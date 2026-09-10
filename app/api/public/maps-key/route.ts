import { NextResponse } from "next/server"

/**
 * Exposes the public Maps JS API key for the static marketing homepage
 * (home.html / quote form). NEXT_PUBLIC_* is already client-safe.
 */
export async function GET() {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || ""
  if (!key) {
    return NextResponse.json({ key: null, error: "not_configured" }, { status: 503 })
  }
  return NextResponse.json({
    key,
    libraries: ["places"],
  })
}
