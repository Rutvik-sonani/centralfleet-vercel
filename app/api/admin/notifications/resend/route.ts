import { NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/middleware/auth"
import { EmailQueueService } from "@/lib/services/email-queue-service"
import { prisma } from "@/lib/prisma"
import { createOrderNote } from "@/lib/admin/order-notes"

async function logResendActivity(params: {
  relatedEntityType?: string
  relatedEntityId?: string
  recipientEmail: string
  subject: string
}) {
  const type = (params.relatedEntityType || "").toLowerCase()
  const id = (params.relatedEntityId || "").trim()
  if (!type || !id) return

  const content = `Notification resent to ${params.recipientEmail} - Subject: "${params.subject}"`

  if (type === "quote") {
    const numeric = Number(id)
    const quote = Number.isFinite(numeric)
      ? await prisma.quote.findUnique({ where: { id: numeric }, select: { id: true } })
      : await prisma.quote.findFirst({ where: { quoteId: id }, select: { id: true } })
    if (!quote) return
    await prisma.quoteNote.create({
      data: {
        quoteId: quote.id,
        content,
        type: "COMMUNICATION",
        authorName: "System",
        activityType: "email_resent",
        isInternal: true,
      },
    })
    return
  }

  if (type === "order") {
    const numeric = Number(id)
    const order = Number.isFinite(numeric)
      ? await prisma.order.findUnique({ where: { id: numeric }, select: { id: true } })
      : await prisma.order.findFirst({ where: { orderId: id }, select: { id: true } })
    if (!order) return
    await createOrderNote({
      orderId: order.id,
      content,
      type: "COMMUNICATION",
      authorName: "System",
      activityType: "email_resent",
      isInternal: true,
    })
    return
  }

  if (type === "invoice") {
    const numeric = Number(id)
    const invoice = Number.isFinite(numeric)
      ? await prisma.invoice.findUnique({ where: { id: numeric }, select: { id: true } })
      : await prisma.invoice.findFirst({ where: { invoiceId: id }, select: { id: true } })
    if (!invoice) return
    await prisma.invoiceNote.create({
      data: {
        invoiceId: invoice.id,
        content,
        type: "COMMUNICATION",
        authorName: "System",
        activityType: "email_resent",
        isInternal: true,
      },
    })
  }
}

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
      try {
        await logResendActivity({
          relatedEntityType,
          relatedEntityId,
          recipientEmail: recipientEmail.trim(),
          subject: subject.trim(),
        })
      } catch (noteError) {
        console.error("[RESEND NOTIFICATION] Failed to log resend note:", noteError)
      }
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
