
import { Order } from "@prisma/client"

const getMonthName = (month: number) => {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  return monthNames[month]
}

export const processAnalyticsData = (orders: Order[]) => {
  // 1. Monthly Shipments
  const monthlyShipments = orders.reduce((acc, order) => {
    const month = getMonthName(order.createdAt.getMonth())
    const year = order.createdAt.getFullYear()
    const key = `${month} ${year}`
    if (!acc[key]) {
      acc[key] = { month: key, shipments: 0 }
    }
    acc[key].shipments++
    return acc
  }, {} as Record<string, { month: string; shipments: number }>)

  // 2. Average Delivery Times
  const deliveryTimes = orders.reduce((acc, order) => {
    if (order.deliveryDate && order.pickupDate) {
      const month = getMonthName(order.createdAt.getMonth())
      const year = order.createdAt.getFullYear()
      const key = `${month} ${year}`
      const deliveryTime = (order.deliveryDate.getTime() - order.pickupDate.getTime()) / (1000 * 3600 * 24)
      if (!acc[key]) {
        acc[key] = { month: key, totalDays: 0, count: 0 }
      }
      acc[key].totalDays += deliveryTime
      acc[key].count++
    }
    return acc
  }, {} as Record<string, { month: string; totalDays: number; count: number }>)

  const avgDeliveryTimes = Object.values(deliveryTimes).map(item => ({
    month: item.month,
    avgDays: parseFloat((item.totalDays / item.count).toFixed(1)),
  }))

  // 3. Cost Trends (Quarterly)
  const costTrends = orders.reduce((acc, order) => {
    const quarter = `Q${Math.floor(order.createdAt.getMonth() / 3) + 1} ${order.createdAt.getFullYear()}`
    if (!acc[quarter]) {
      acc[quarter] = { quarter, cost: 0 }
    }
    acc[quarter].cost += order.price || 0
    return acc
  }, {} as Record<string, { quarter: string; cost: number }>)

  // 4. On-Time Delivery Performance
  const onTimeDeliveries = orders.filter(
    order => order.deliveryDate && order.estimatedDeliveryDate && order.deliveryDate <= order.estimatedDeliveryDate
  ).length
  const totalDeliveries = orders.filter(order => order.deliveryDate).length
  const onTimePercentage = totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 100

  // 5. Top Locations
  const pickupLocations = orders.reduce((acc, order) => {
    const location = order.pickupLocation
    if (location) {
      acc[location] = (acc[location] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)

  const deliveryLocations = orders.reduce((acc, order) => {
    const location = order.deliveryLocation
    if (location) {
      acc[location] = (acc[location] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)

  const formatLocations = (locations: Record<string, number>) => {
    const total = Object.values(locations).reduce((sum, count) => sum + count, 0)
    if (total === 0) return []
    return Object.entries(locations)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, value]) => ({ name, value: (value / total) * 100 }))
  }

  // 6. Popular Routes
  const popularRoutes = orders.reduce((acc, order) => {
    if (order.pickupLocation && order.deliveryLocation) {
      const route = `${order.pickupLocation} → ${order.deliveryLocation}`
      acc[route] = (acc[route] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)

  const sortedPopularRoutes = Object.entries(popularRoutes)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([route, shipments]) => ({ route, shipments }))

  // 7. Key Metrics
  const overallAverageDeliveryTime = avgDeliveryTimes.reduce((sum, item) => sum + item.avgDays, 0) / (avgDeliveryTimes.length || 1)
  const bestRoute = sortedPopularRoutes.length > 0 ? sortedPopularRoutes[0].route : "N/A"
  const totalSavings = orders.reduce((sum, order) => sum + (order.retailPrice - order.price), 0)

  return {
    monthlyShipments: Object.values(monthlyShipments),
    deliveryTimes: avgDeliveryTimes,
    costTrends: Object.values(costTrends),
    onTimeData: [
      { name: "On Time", value: parseFloat(onTimePercentage.toFixed(1)) },
      { name: "Late", value: parseFloat((100 - onTimePercentage).toFixed(1)) },
    ],
    pickupLocations: formatLocations(pickupLocations),
    deliveryLocations: formatLocations(deliveryLocations),
    popularRoutes: sortedPopularRoutes,
    keyMetrics: {
      overallAverage: parseFloat(overallAverageDeliveryTime.toFixed(1)),
      bestRoute: bestRoute,
      totalSavings: totalSavings,
      onTimePercentage: parseFloat(onTimePercentage.toFixed(1)),
    },
  }
}
