/**
 * Normalize public app base URL used in emails/links.
 * Strips smart quotes and ensures an http(s) protocol.
 */
export function getAppBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000")
    .trim()
    .replace(/^[\u201C\u201D\u2018\u2019"']+|[\u201C\u201D\u2018\u2019"']+$/g, "")
    .replace(/\/+$/, "")

  if (/^https?:\/\//i.test(raw)) return raw
  return `https://${raw}`
}
