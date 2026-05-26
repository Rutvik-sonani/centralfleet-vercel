/**
 * Public customer quote links (no login required).
 * Pattern mirrors /carrier-quote/{quoteId}/{carrierId}.
 */
export function buildCustomerQuotePublicLink(quoteId: string, userId: number): string {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://centralfleet.ca'
  return `${baseUrl}/customer-quote/${encodeURIComponent(quoteId)}/${userId}`
}
