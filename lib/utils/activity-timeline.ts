/**
 * Shared Activity Timeline mapping + formatting (admin modules).
 */

export type ActivityTimelineVariant = "success" | "email" | "system" | "note"

/** Pre-filled when opening Resend Notification (quote email rows). */
export interface ActivityTimelineResendPayload {
  recipient: string
  subject: string
  body: string
  sentByLabel: string
  sentAtLabel: string
}

export interface ActivityTimelineItem {
  id: string
  title: string
  description?: string
  metaLine: string
  variant: ActivityTimelineVariant
  showEmailBadge?: boolean
  /** If set, Resend opens the full editor; otherwise a minimal draft from description. */
  resend?: ActivityTimelineResendPayload | null
}

/** Build resend form defaults for quote activity (carrier / customer email notes). */
export function buildQuoteResendPayload(
  note: { content: string; authorName?: string; createdAt?: string },
  quote: {
    route: { pickup: { city: string; state: string }; delivery: { city: string; state: string } }
    vehicles?: Array<unknown>
    customer?: { email?: string }
  }
): ActivityTimelineResendPayload | null {
  const meta = getQuoteNoteTimelineMeta(note)
  if (meta.variant !== "email") return null

  const emailInContent = note.content.match(/[\w.+-]+@[\w.-]+\.[\w.-]+/)
  const lower = note.content.toLowerCase()
  const isCarrier =
    meta.title.toLowerCase().includes("carrier") || lower.includes("carrier") || lower.includes("logistics")

  let recipient = emailInContent ? emailInContent[0] : ""
  if (!recipient && !isCarrier && quote.customer?.email) {
    recipient = quote.customer.email
  }

  const pc = quote.route.pickup.city
  const ps = quote.route.pickup.state
  const dc = quote.route.delivery.city
  const ds = quote.route.delivery.state
  const n = quote.vehicles?.length ?? 1
  const vLabel = n === 1 ? "1 Vehicle" : `${n} Vehicles`

  const subject = isCarrier
    ? `Quote Request - ${pc}, ${ps} to ${dc}, ${ds} (${vLabel})`
    : `Transport Quote - ${pc}, ${ps} to ${dc}, ${ds} (${vLabel})`

  const body = note.content.trim()

  return {
    recipient,
    subject,
    body,
    sentByLabel: note.authorName || "System",
    sentAtLabel: formatActivityTimestamp(note.createdAt),
  }
}

const prettifyToken = (text: string): string => {
  const withSpaces = text.replace(/_/g, " ")
  return withSpaces.replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Prettify system note content (status lines, underscores). */
export function formatNoteContentForDisplay(content: string): string {
  const statusMatch = content.match(/^(Status changed:\s*)([^>]+)(->|→)\s*(.+)$/i)
  if (statusMatch) {
    const prefix = statusMatch[1]
    const from = statusMatch[2].trim()
    const arrow = statusMatch[3]
    const to = statusMatch[4].trim()
    return `${prefix}${prettifyToken(from)} ${arrow} ${prettifyToken(to)}`
  }
  return content.replace(/([a-z]+(?:_[a-z]+)+)/gi, (m) => prettifyToken(m))
}

export function formatActivityTimestamp(iso?: string): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

export function getQuoteNoteTimelineMeta(note: {
  content: string
  type?: string
  authorName?: string
  activityType?: string
}): { title: string; variant: ActivityTimelineVariant; showEmailBadge: boolean } {
  const author = (note.authorName || "").trim()
  const isSystem = author.toLowerCase() === "system"
  const at = (note.activityType || "").toLowerCase()
  const content = note.content || ""
  const lower = content.toLowerCase()

  const activityTitleMap: Record<string, string> = {
    status_change: "Status changed",
    route_update: "Route updated",
    instructions_update: "Special instructions updated",
    pricing_update: "Pricing updated",
    vehicles_update: "Vehicles updated",
    vehicle_update: "Vehicle updated",
    full_update: "Quote updated",
  }

  const looksEmail =
    /@/.test(content) ||
    /\b(sent to|email|e-mail|mail sent|proposal sent|quote request sent)\b/i.test(content)

  if (looksEmail && isSystem) {
    return {
      title: lower.includes("carrier") ? "Carrier quote request sent" : "Customer quote email sent",
      variant: "email",
      showEmailBadge: true,
    }
  }

  if (at && activityTitleMap[at]) {
    let variant: ActivityTimelineVariant = "system"
    if (at === "status_change") {
      const accepted = /->\s*accepted|quote_accepted|accepted\b/i.test(content)
      if (accepted) variant = "success"
    }
    return { title: activityTitleMap[at], variant, showEmailBadge: false }
  }

  if (content.startsWith("Status changed:")) {
    const accepted = /->\s*accepted|quote_accepted/i.test(content)
    return {
      title: "Status changed",
      variant: accepted ? "success" : "system",
      showEmailBadge: false,
    }
  }

  if (isSystem) {
    const line = content.split("\n")[0].trim()
    const title = line.length > 90 ? `${line.slice(0, 87)}…` : line
    return { title: title || "System activity", variant: "system", showEmailBadge: false }
  }

  return { title: "Internal note", variant: "note", showEmailBadge: false }
}

export function quoteNoteToActivityItem(note: {
  id: string
  content: string
  authorName?: string
  createdAt?: string
  type?: string
  activityType?: string
}): ActivityTimelineItem {
  const meta = getQuoteNoteTimelineMeta(note)
  const body = formatNoteContentForDisplay(note.content)
  const actor = note.authorName || "System"
  const ts = formatActivityTimestamp(note.createdAt)
  const metaLine = ts ? `${ts} • ${actor}` : actor
  const showDescription = body.trim().length > 0 && body.trim() !== meta.title.trim()

  return {
    id: String(note.id),
    title: meta.title,
    description: showDescription ? body : undefined,
    metaLine,
    variant: meta.variant,
    showEmailBadge: meta.showEmailBadge,
  }
}

function humanizeNoteType(type?: string): string {
  if (!type) return "Activity"
  const t = type.toLowerCase()
  const map: Record<string, string> = {
    note: "Internal note",
    manual: "Internal note",
    status_change: "Status changed",
    communication: "Communication",
    dispatch: "Dispatch",
    customer_call: "Customer call",
    carrier_contact: "Carrier contact",
    order_creation: "Order created",
    pickup_confirmed: "Pickup confirmed",
    delivery_confirmed: "Delivery confirmed",
    system_update: "System update",
  }
  if (map[t]) return map[t]
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Orders, customers, carriers, invoices — generic internal notes. */
export function mapGenericInternalNoteToActivityItem(note: {
  id: string
  content: string
  author?: string
  authorName?: string
  type?: string
  timestamp?: string
  createdAt?: string
}): ActivityTimelineItem {
  const author = (note.authorName || note.author || "System").trim()
  const isSystem = author.toLowerCase() === "system"
  const content = note.content || ""
  const lower = content.toLowerCase()

  const looksEmail =
    /@/.test(content) ||
    /\b(sent to|email|e-mail|mail sent|missed pickup|missed delivery|carrier email|notification)\b/i.test(
      content
    )

  let title: string
  let variant: ActivityTimelineVariant
  let showEmailBadge = false

  if (!isSystem) {
    title = "Internal note"
    variant = "note"
  } else if (looksEmail) {
    variant = "email"
    showEmailBadge = true
    title =
      lower.includes("carrier") || lower.includes("missed") ? "Carrier notification sent" : "Email sent"
  } else if (note.type === "status_change" || content.startsWith("Status changed:")) {
    title = "Status changed"
    variant = /accepted|quote_accepted|confirmed/i.test(content) ? "success" : "system"
  } else {
    const fromType = humanizeNoteType(note.type)
    if (fromType !== "Activity" && fromType !== "Internal note") {
      title = fromType
      variant = "system"
    } else {
      const line = content.split("\n")[0].trim()
      title = line.length > 90 ? `${line.slice(0, 87)}…` : line || "System activity"
      variant = "system"
    }
  }

  const ts =
    note.timestamp ||
    (note.createdAt ? formatActivityTimestamp(note.createdAt) : "")
  const metaLine = ts ? `${ts} • ${author}` : author

  const body = formatNoteContentForDisplay(content)
  const showDescription = body.trim().length > 0 && body.trim() !== title.trim()

  return {
    id: String(note.id),
    title,
    description: showDescription ? body : undefined,
    metaLine,
    variant,
    showEmailBadge,
  }
}
