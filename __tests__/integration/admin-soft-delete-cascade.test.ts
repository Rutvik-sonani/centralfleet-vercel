import { deleteOrder } from '@/lib/admin/orders'
import { deleteQuote } from '@/lib/admin/quotes'
import { prisma } from '@/lib/prisma'
import { syncOrderBridgeOnOrderDelete } from '@/lib/services/order-webhook-service'
import { syncInquiryBridgeOnQuoteDelete } from '@/lib/services/inquiry-webhook-service'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: jest.fn(),
  },
}))

jest.mock('@/lib/services/order-webhook-service', () => ({
  syncOrderBridgeOnOrderDelete: jest.fn(),
}))

jest.mock('@/lib/services/inquiry-webhook-service', () => ({
  syncInquiryBridgeOnQuoteDelete: jest.fn(),
}))

describe('Admin soft delete cascade', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('deleteOrder soft-deletes order and related invoices', async () => {
    const tx = {
      order: {
        findFirst: jest.fn().mockResolvedValue({ id: 101 }),
        update: jest.fn().mockResolvedValue({ id: 101 }),
      },
      invoice: {
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    }

    ;(prisma.$transaction as jest.Mock).mockImplementation(async (cb: any) => cb(tx))

    const deleted = await deleteOrder(101, 999)

    expect(deleted).toBe(true)
    expect(tx.order.findFirst).toHaveBeenCalledWith({
      where: { id: 101, deletedAt: null },
      select: { id: true },
    })
    expect(tx.invoice.updateMany).toHaveBeenCalled()
    expect(tx.order.update).toHaveBeenCalled()
    expect(syncOrderBridgeOnOrderDelete).toHaveBeenCalledWith(101)
  })

  test('deleteQuote soft-deletes quote, related orders and invoices', async () => {
    const tx = {
      quote: {
        findFirst: jest.fn().mockResolvedValue({ id: 55 }),
        update: jest.fn().mockResolvedValue({ id: 55 }),
      },
      order: {
        findMany: jest.fn().mockResolvedValue([{ id: 201 }, { id: 202 }]),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      invoice: {
        updateMany: jest.fn().mockResolvedValue({ count: 3 }),
      },
    }

    ;(prisma.$transaction as jest.Mock).mockImplementation(async (cb: any) => cb(tx))

    const deleted = await deleteQuote(55, 999)

    expect(deleted).toBe(true)
    expect(tx.quote.findFirst).toHaveBeenCalledWith({
      where: { id: 55, deletedAt: null },
      select: { id: true },
    })
    expect(tx.order.findMany).toHaveBeenCalled()
    expect(tx.order.updateMany).toHaveBeenCalled()
    expect(tx.invoice.updateMany).toHaveBeenCalled()
    expect(tx.quote.update).toHaveBeenCalled()
    expect(syncInquiryBridgeOnQuoteDelete).toHaveBeenCalledWith(55)
    expect(syncOrderBridgeOnOrderDelete).toHaveBeenCalledWith(201)
    expect(syncOrderBridgeOnOrderDelete).toHaveBeenCalledWith(202)
  })
})
