import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { createdAtFilterFromPeriod } from '@/lib/admin/dashboard-period'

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

/**
 * Orders store the quote-level carrier cost on every vehicle order.
 * The admin UI divides that by vehicle/order count; KPIs must do the same
 * so multi-vehicle quotes are not counted once per order.
 * If carrier_cost already matches carrier_cost_per_vehicle, it is already allocated.
 */
const allocatedCarrierCostSql = Prisma.sql`
  CASE
    WHEN COALESCE(qv.vehicle_count, oc.order_count, 1) <= 1 THEN COALESCE(o.carrier_cost, 0)
    WHEN o.carrier_cost_per_vehicle IS NOT NULL
         AND ABS(COALESCE(o.carrier_cost, 0) - o.carrier_cost_per_vehicle) < 1
      THEN COALESCE(o.carrier_cost, 0)
    ELSE COALESCE(o.carrier_cost, 0) / COALESCE(qv.vehicle_count, oc.order_count, 1)
  END
`

const billedFromSql = Prisma.sql`
  FROM orders o
  LEFT JOIN (
    SELECT quote_id, COUNT(*)::int AS vehicle_count
    FROM quote_vehicles
    GROUP BY quote_id
  ) qv ON qv.quote_id = o.quote_id
  LEFT JOIN (
    SELECT quote_id, COUNT(*)::int AS order_count
    FROM orders
    WHERE deleted_at IS NULL
    GROUP BY quote_id
  ) oc ON oc.quote_id = o.quote_id
`

async function getBilledFinancials(extraWhere: Prisma.Sql): Promise<{ revenue: number; cost: number }> {
  const rows = await prisma.$queryRaw<{ revenue: number | null; cost: number | null }[]>`
    SELECT
      COALESCE(SUM(o.customer_price), 0)::float AS revenue,
      COALESCE(SUM(${allocatedCarrierCostSql}), 0)::float AS cost
    ${billedFromSql}
    WHERE o.deleted_at IS NULL
      AND o.status <> 'cancelled'
      AND ${extraWhere}
  `
  return {
    revenue: Number(rows[0]?.revenue || 0),
    cost: Number(rows[0]?.cost || 0),
  }
}

function financialValue(metric: DashboardMetric, revenue: number, cost: number): number {
  if (metric === 'total_revenue') return revenue
  if (metric === 'carrier_cost') return cost
  return revenue - cost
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

  const { revenue, cost } = await getBilledFinancials(
    Prisma.sql`EXTRACT(MONTH FROM o.created_at) = ${monthNum}`
  )
  return financialValue(metric, revenue, cost)
}

async function metricFromCreatedAt(
  metric: DashboardMetric,
  createdAt?: Prisma.DateTimeFilter
): Promise<number> {
  const baseWhere: Prisma.OrderWhereInput = {
    deletedAt: null,
    ...(createdAt ? { createdAt } : {}),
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
    case 'total_revenue':
    case 'carrier_cost':
    case 'profit': {
      const extraWhere = createdAt?.gte && createdAt?.lt
        ? Prisma.sql`o.created_at >= ${createdAt.gte} AND o.created_at < ${createdAt.lt}`
        : createdAt?.gte
          ? Prisma.sql`o.created_at >= ${createdAt.gte}`
          : createdAt?.lt
            ? Prisma.sql`o.created_at < ${createdAt.lt}`
            : Prisma.sql`TRUE`
      const { revenue, cost } = await getBilledFinancials(extraWhere)
      return financialValue(metric, revenue, cost)
    }
  }
}

export async function getDashboardMetric(
  metric: DashboardMetric,
  month?: string | null,
  year?: string | null,
  from?: string | null,
  to?: string | null
): Promise<number> {
  const range = createdAtFilterFromPeriod(from, to)
  if (range) {
    return metricFromCreatedAt(metric, range)
  }

  const monthNum = parseMonth(month)
  const yearAll = !year || year === 'all'

  if (monthNum != null && yearAll) {
    return metricFromMonthAcrossYears(metric, monthNum)
  }

  return metricFromCreatedAt(metric, buildCreatedAtFilter(month, year))
}
