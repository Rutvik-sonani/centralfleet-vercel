import type { ActivityTimelineItem, ActivityTimelineResendPayload } from "@/lib/utils/activity-timeline"
import { formatActivityTimestamp } from "@/lib/utils/activity-timeline"

export interface EmailLogUiData {
  id: string
  templateType: string
  recipientEmail: string
  relatedEntityType: string | null
  relatedEntityId: string | null
  status: "PENDING" | "SENT" | "FAILED"
  attempts: number
  errorMessage: string | null
  emailData: any
  createdAt: string
  sentAt: string | null
  updatedAt: string
}

const asText = (value: unknown): string => (typeof value === "string" ? value.trim() : "")

const formatTemplateName = (templateType: string): string =>
  templateType
    .split("_")
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
    .join(" ")

const firstBodyMatch = (emailData: any): string => {
  const candidates = [
    emailData?.CUSTOM_CONTENT,
    emailData?.customContent,
    emailData?.manualBody,
    emailData?.html,
    emailData?.text,
    emailData?.body,
    emailData?.content,
    emailData?.message,
  ]
  for (const v of candidates) {
    const t = asText(v)
    if (t) return t
  }
  return ""
}

const firstSubjectMatch = (emailData: any): string => {
  const candidates = [
    emailData?.CUSTOM_SUBJECT,
    emailData?.customSubject,
    emailData?.manualSubject,
    emailData?.subject,
    emailData?.title,
  ]
  for (const v of candidates) {
    const t = asText(v)
    if (t) return t
  }
  return ""
}

const fallbackBodyFromTemplateData = (templateType: string, emailData: any): string => {
  const skipKeys = new Set([
    "CUSTOM_CONTENT",
    "customContent",
    "CUSTOM_SUBJECT",
    "customSubject",
    "ccEmail",
    "recipientEmails",
    // Never show raw buffers in the editor
    "pdfBuffer",
    "PDF_BUFFER",
    // Never show invoice URLs/links in the resend editor
    "invoiceLink",
    "INVOICE_LINK",
    "invoice_link",
  ])

  const rows = Object.entries(emailData || {})
    .filter(([k, v]) => {
      const keyLower = k.toLowerCase()
      if (skipKeys.has(k)) return false
      if (keyLower.includes("pdfbuffer") || keyLower.includes("buffer")) return false
      if (keyLower.includes("invoicelink") || keyLower.includes("invoice_link") || keyLower.includes("invoiceurl")) return false
      if (typeof v === "object" || v === null) return false
      const s = String(v).trim()
      if (!s) return false
      // Avoid dumping huge base64 blobs
      if (s.length > 400) return false
      return true
    })
    .slice(0, 8)
    .map(([k, v]) => `${k}: ${String(v)}`)

  if (!rows.length) {
    return `Resending ${formatTemplateName(templateType)} notification.`
  }

  return `Resending ${formatTemplateName(templateType)} notification.\n\n${rows.join("\n")}`
}

const sanitizeResendBody = (body: string): string => {
  // Remove any URL (invoice links, tracking links, etc.) to keep editor content clean.
  const withoutUrls = body.replace(/https?:\/\/\S+/gi, "")
  // Remove common invoice link lines (covers both text and rendered fallback formats).
  const withoutInvoiceLine = withoutUrls
    .replace(/You can also view your invoice here:.*$/gim, "")
    .replace(/View Invoice.*$/gim, "")
  return withoutInvoiceLine.trim()
}

export function buildEmailLogResendPayload(log: EmailLogUiData): ActivityTimelineResendPayload {
  const subject = firstSubjectMatch(log.emailData) || formatTemplateName(log.templateType)
  const rawBody = firstBodyMatch(log.emailData) || fallbackBodyFromTemplateData(log.templateType, log.emailData)
  const body = sanitizeResendBody(rawBody)

  return {
    recipient: asText(log.recipientEmail),
    subject,
    body,
    sentByLabel: "System",
    sentAtLabel: formatActivityTimestamp(log.sentAt || log.createdAt),
  }
}

export function buildEmailLogTimelineItems(log: EmailLogUiData): ActivityTimelineItem[] {
  const items: ActivityTimelineItem[] = [
    {
      id: `${log.id}-created`,
      title: "Email created",
      description: `${formatTemplateName(log.templateType)} was queued for ${log.recipientEmail}.`,
      metaLine: `${formatActivityTimestamp(log.createdAt)} • System`,
      variant: "system",
    },
  ]

  if (log.sentAt) {
    items.push({
      id: `${log.id}-sent`,
      title: "Email sent",
      description: `Delivered to ${log.recipientEmail}.`,
      metaLine: `${formatActivityTimestamp(log.sentAt)} • System`,
      variant: "email",
      showEmailBadge: true,
      resend: buildEmailLogResendPayload(log),
    })
  }

  if (log.status === "FAILED") {
    items.push({
      id: `${log.id}-failed`,
      title: "Email failed",
      description: log.errorMessage || "Email failed to send.",
      metaLine: `${formatActivityTimestamp(log.updatedAt)} • System`,
      variant: "system",
    })
  }

  if (log.attempts > 1) {
    items.push({
      id: `${log.id}-attempts`,
      title: "Resend attempts",
      description: `${log.attempts} total attempts.`,
      metaLine: `${formatActivityTimestamp(log.updatedAt)} • System`,
      variant: "note",
    })
  }

  items.push({
    id: `${log.id}-updated`,
    title: "Last updated",
    metaLine: `${formatActivityTimestamp(log.updatedAt)} • System`,
    variant: "system",
  })

  return items
}
