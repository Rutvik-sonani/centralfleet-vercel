import { prisma } from './prisma'
import { buildCustomerQuotePublicLink } from './quote-public-link'
import { emailQueueService } from './services/email-queue-service'

/**
 * Send quote-ready email when admin sends quote to customer (status SENT).
 * Respects quote.emailNotificationSent set by the admin "notify email" checkbox.
 */
export async function sendQuoteReadyEmailIfRequested(quoteId: number): Promise<void> {
  try {
    const quoteMeta = await prisma.quote.findUnique({
      where: { id: quoteId },
      select: { emailNotificationSent: true, quoteId: true },
    })

    if (quoteMeta?.emailNotificationSent !== true) {
      console.log(
        `[QUOTE EMAIL] Skipping quote ready email for ${quoteMeta?.quoteId ?? quoteId} (email flag disabled)`
      )
      return
    }

    const quoteData = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: { user: true, vehicles: true },
    })

    if (!quoteData?.user?.email) {
      console.warn(`[QUOTE EMAIL] No customer email for quote id ${quoteId}`)
      return
    }

    const vehicleDetails =
      quoteData.vehicles
        ?.map((v) => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim())
        .join(', ') || 'Vehicle details pending'

    const publicQuoteLink = buildCustomerQuotePublicLink(quoteData.quoteId, quoteData.userId)
    const templateData = {
      customerEmail: quoteData.user.email,
      customerName: quoteData.user.firstName || 'Customer',
      quoteId: quoteData.quoteId,
      vehicleDetails,
      pickupCity: quoteData.pickupCity,
      pickupState: quoteData.pickupState,
      deliveryCity: quoteData.deliveryCity,
      deliveryState: quoteData.deliveryState,
      pickupAddress: quoteData.pickupAddress,
      deliveryAddress: quoteData.deliveryAddress,
      price: quoteData.totalPrice != null ? quoteData.totalPrice.toFixed(2) : 'TBD',
      timeline: quoteData.transitDays || '2–3 days',
      quoteLink: publicQuoteLink,
    }

    const emailResult = await emailQueueService.queueEmail({
      recipientEmail: quoteData.user.email,
      templateType: 'quote_ready',
      relatedEntityType: 'quote',
      relatedEntityId: quoteData.quoteId,
      templateData,
    })

    if (emailResult.success && !emailResult.skipped) {
      console.log(
        `[QUOTE EMAIL] Quote ready email sent for ${quoteData.quoteId}: ${emailResult.messageId}`
      )
    } else if (emailResult.skipped) {
      console.log(`[QUOTE EMAIL] Quote ready email skipped for ${quoteData.quoteId}: ${emailResult.reason}`)
    } else {
      console.error(
        `[QUOTE EMAIL] Failed to send quote ready email for ${quoteData.quoteId}: ${emailResult.error}`
      )
    }
  } catch (error) {
    console.error('[QUOTE EMAIL] Error sending quote ready email:', error)
  }
}
