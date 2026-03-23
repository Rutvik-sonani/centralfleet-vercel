import { getAllOrders } from '@/lib/admin/orders'
import { getAllQuotes } from '@/lib/admin/quotes'
import { getAllInvoices } from '@/lib/admin/invoices'
import { prisma } from '@/lib/prisma'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    order: {
      count: jest.fn().mockResolvedValue(0),
      findMany: jest.fn().mockResolvedValue([]),
    },
    quote: {
      count: jest.fn().mockResolvedValue(0),
      findMany: jest.fn().mockResolvedValue([]),
    },
    invoice: {
      count: jest.fn().mockResolvedValue(0),
      findMany: jest.fn().mockResolvedValue([]),
    },
  },
}))

describe('Admin read paths exclude soft-deleted records', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('orders list includes deletedAt: null filter', async () => {
    await getAllOrders({})

    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ deletedAt: null }),
      }),
    )
  })

  test('quotes list includes deletedAt: null filter', async () => {
    await getAllQuotes({})

    expect(prisma.quote.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ deletedAt: null }),
      }),
    )
  })

  test('invoices list includes deletedAt: null filter', async () => {
    await getAllInvoices({})

    expect(prisma.invoice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ deletedAt: null }),
      }),
    )
  })
})
