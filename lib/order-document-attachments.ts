import { readFile } from 'fs/promises'
import path from 'path'
import type { EmailAttachment } from '@/lib/services/email-template-service'

/** Skip individual files larger than this (bytes). */
const MAX_FILE_BYTES = 15 * 1024 * 1024
/** Stop adding files once total attached size reaches this (bytes). */
const MAX_TOTAL_BYTES = 25 * 1024 * 1024

/**
 * Load files from `order_documents` (uploads under `public/`) for use as email attachments.
 * Uses a dynamic Prisma import to avoid circular init with `lib/prisma.ts`.
 */
export async function loadOrderDocumentsAsEmailAttachments(
  orderDbId: number
): Promise<EmailAttachment[]> {
  const { prisma } = await import('@/lib/prisma')
  const docs = await prisma.order_documents.findMany({
    where: { order_id: orderDbId },
    orderBy: { uploaded_at: 'asc' },
  })

  const out: EmailAttachment[] = []
  let total = 0

  for (const doc of docs) {
    if (!doc.url || !doc.url.startsWith('/')) continue

    if (doc.file_size > MAX_FILE_BYTES) {
      console.warn(
        `[order-document-attachments] Skipping oversized document ${doc.id} (${doc.file_size} bytes)`
      )
      continue
    }

    const relative = doc.url.replace(/^\//, '')
    const fullPath = path.join(process.cwd(), 'public', relative)

    try {
      const buf = await readFile(fullPath)
      if (total + buf.length > MAX_TOTAL_BYTES) {
        console.warn(
          '[order-document-attachments] Total attachment size limit reached; remaining documents omitted'
        )
        break
      }
      total += buf.length

      const ext = path.extname(relative) || ''
      const safeBase = doc.name.replace(/[/\\?%*:|"<>]/g, '_').trim().slice(0, 180) || 'document'
      const filename = `${safeBase}-${doc.id.slice(0, 8)}${safeBase.toLowerCase().endsWith(ext.toLowerCase()) ? '' : ext}`

      out.push({
        filename,
        content: buf,
        contentType: doc.mime_type || 'application/octet-stream',
      })
    } catch (e) {
      console.error(`[order-document-attachments] Could not read ${fullPath}:`, e)
    }
  }

  return out
}
