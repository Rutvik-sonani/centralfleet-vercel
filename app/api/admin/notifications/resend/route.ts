import { NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/middleware/auth"
import { EmailQueueService } from "@/lib/services/email-queue-service"

/**
 * Resend a notification email with admin-edited recipient, subject, and body.
 * Uses template `custom_html_email` via queue type `admin_manual_resend`.
 */
export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const {
      recipientEmail,
      subject,
      body: messageBody,
      relatedEntityType,
      relatedEntityId,
    } = body as {
      recipientEmail?: string
      subject?: string
      body?: string
      relatedEntityType?: string
      relatedEntityId?: string
    }

    if (!recipientEmail?.trim() || !subject?.trim() || messageBody === undefined || messageBody === null) {
      return NextResponse.json(
        { error: "recipientEmail, subject, and body are required" },
        { status: 400 }
      )
    }

    const emailQueueService = new EmailQueueService()
    const result = await emailQueueService.queueEmail({
      recipientEmail: recipientEmail.trim(),
      templateType: "admin_manual_resend",
      templateData: {
        manualSubject: subject.trim(),
        manualBody: String(messageBody),
      },
      relatedEntityType: relatedEntityType || "manual_resend",
      relatedEntityId: relatedEntityId || undefined,
    })

    if (result.success && !result.skipped) {
      return NextResponse.json({ success: true, messageId: result.messageId })
    }
    if (result.skipped) {
      return NextResponse.json(
        { success: false, error: result.reason || "Email was skipped (duplicate key)." },
        { status: 409 }
      )
    }
    return NextResponse.json({ success: false, error: result.error || "Send failed" }, { status: 500 })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Server error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
