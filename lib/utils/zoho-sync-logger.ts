import { appendFile, mkdir } from 'fs/promises'
import path from 'path'

type ZohoSyncEntity =
  | 'carrier_vendor_create'
  | 'customer_contact_create'
  | 'quote_vendor_bill_create'
  | 'quote_vendor_po_create'
  | 'order_invoice_confirm'
  | 'order_invoice_sync_manual'
  | 'invoice_mark_paid'
type ZohoSyncStatus = 'success' | 'error' | 'info'

export async function logZohoSyncEvent(params: {
  entity: ZohoSyncEntity
  status: ZohoSyncStatus
  message: string
  metadata?: Record<string, unknown>
}): Promise<void> {
  try {
    const logsDir = path.join(process.cwd(), 'logs')
    const logFile = path.join(logsDir, 'zoho-sync.log')
    await mkdir(logsDir, { recursive: true })

    const payload = {
      timestamp: new Date().toISOString(),
      entity: params.entity,
      status: params.status,
      message: params.message,
      metadata: params.metadata || {},
    }

    await appendFile(logFile, `${JSON.stringify(payload)}\n`, 'utf8')
  } catch (error) {
    console.error('[ZOHO SYNC LOGGER] Failed to write log file:', error)
  }
}

