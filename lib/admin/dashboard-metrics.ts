import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export const DASHBOARD_METRICS = [
  'total_orders',
  'active_orders',
  'total_revenue',
  'carrier_cost',
  'profit',
] as const

export type DashboardMetric = (typeof DASHBOARD_METRICS)[number]

export function isDashboardMetric(value: string): value is DashboardMetric {
  return (DASHBOARD_METRICS as readonly string[]).includes(value)
}

export function buildCreatedAtFilter(month?: string | null, year?: string | null): Prisma.DateTimeFilter | undefined {
  const monthNum = month && month !== 'all' ? parseInt(month, 10) : null
  const yearNum = year && year !== 'all' ? parseInt(year, 10) : null

  if (monthNum != null && (monthNum < 1 || monthNum > 12 || Number.isNaN(monthNum))) {
    return undefined
  }
  if (yearNum != null && (yearNum < 2000 || yearNum > 2100 || Number.isNaN(yearNum))) {
    return undefined
  }

  if (yearNum != null && monthNum != null) {
    return {
      gte: new Date(yearNum, monthNum - 1, 1),
      lt: new Date(yearNum, monthNum, 1),
    }
  }

  if (yearNum != null) {
    return {
      gte: new Date(yearNum, 0, 1),
      lt: new Date(yearNum + 1, 0, 1),
    }
  }

  return undefined
}

function parseMonth(month?: string | null): number | null {
  if (!month || month === 'all') return null
  const monthNum = parseInt(month, 10)
  if (monthNum < 1 || monthNum > 12 || Number.isNaN(monthNum)) return null
  return monthNum
}

async function metricFromMonthAcrossYears(metric: DashboardMetric, monthNum: number): Promise<number> {
  if (metric === 'total_orders') {
    const rows = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*)::bigint AS count
      FROM orders
      WHERE deleted_at IS NULL
        AND EXTRACT(MONTH FROM created_at) = ${monthNum}
    `
    return Number(rows[0]?.count || 0)
  }

  if (metric === 'active_orders') {
    const rows = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*)::bigint AS count
      FROM orders
      WHERE deleted_at IS NULL
        AND EXTRACT(MONTH FROM created_at) = ${monthNum}
        AND status IN ('pending', 'confirmed', 'in_transit')
    `
    return Number(rows[0]?.count || 0)
  }

  const rows = await prisma.$queryRaw<{ revenue: number | null; cost: number | null }[]>`
    SELECT
      COALESCE(SUM(customer_price), 0)::float AS revenue,
      COALESCE(SUM(carrier_cost), 0)::float AS cost
    FROM orders
    WHERE deleted_at IS NULL
      AND EXTRACT(MONTH FROM created_at) = ${monthNum}
      AND status <> 'cancelled'
  `
  const revenue = Number(rows[0]?.revenue || 0)
  const cost = Number(rows[0]?.cost || 0)
  if (metric === 'total_revenue') return revenue
  if (metric === 'carrier_cost') return cost
  return revenue - cost
}

export async function getDashboardMetric(
  metric: DashboardMetric,
  month?: string | null,
  year?: string | null
): Promise<number> {
  const monthNum = parseMonth(month)
  const yearAll = !year || year === 'all'

  if (monthNum != null && yearAll) {
    return metricFromMonthAcrossYears(metric, monthNum)
  }

  const createdAt = buildCreatedAtFilter(month, year)
  const baseWhere: Prisma.OrderWhereInput = {
    deletedAt: null,
    ...(createdAt ? { createdAt } : {}),
  }
  const billedWhere: Prisma.OrderWhereInput = {
    ...baseWhere,
    status: { not: 'CANCELLED' },
  }

  switch (metric) {
    case 'total_orders':
      return prisma.order.count({ where: baseWhere })
    case 'active_orders':
      return prisma.order.count({
        where: {
          ...baseWhere,
          status: { in: ['PENDING', 'CONFIRMED', 'IN_TRANSIT'] },
        },
      })
    case 'total_revenue': {
      const result = await prisma.order.aggregate({
        where: billedWhere,
        _sum: { customerPrice: true },
      })
      return Number(result._sum.customerPrice || 0)
    }
    case 'carrier_cost': {
      const result = await prisma.order.aggregate({
        where: billedWhere,
        _sum: { carrierCost: true },
      })
      return Number(result._sum.carrierCost || 0)
    }
    case 'profit': {
      const result = await prisma.order.aggregate({
        where: billedWhere,
        _sum: { customerPrice: true, carrierCost: true },
      })
      return Number(result._sum.customerPrice || 0) - Number(result._sum.carrierCost || 0)
    }
  }
}

