/**
 * Test script to verify order/quote fixes
 * Run with: node test-order-fixes.js
 */

const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testOrderFixes() {
  console.log('🧪 Testing Order/Quote System Fixes...\n')
  
  try {
    // Test 1: Check if new order fields exist
    console.log('1️⃣ Testing Order Schema Fields...')
    const sampleOrder = await prisma.order.findFirst({
      select: {
        id: true,
        customerPrice: true,
        carrierCost: true,
        carrierId: true,
        assignedCarrierQuoteId: true,
        margin: true,
        marginPercentage: true
      }
    })
    
    if (sampleOrder !== null) {
      console.log('✅ Order schema fields accessible')
      console.log('📊 Sample order pricing:', {
        customerPrice: sampleOrder.customerPrice,
        carrierCost: sampleOrder.carrierCost,
        margin: sampleOrder.margin
      })
    } else {
      console.log('ℹ️ No orders found to test schema')
    }
    
    // Test 2: Check multi-vehicle quotes
    console.log('\n2️⃣ Testing Multi-Vehicle Quote Processing...')
    const multiVehicleQuotes = await prisma.quote.findMany({
      include: {
        vehicles: true,
        orders: true
      },
      where: {
        vehicles: {
          some: {}
        }
      },
      take: 5
    })
    
    console.log(`📋 Found ${multiVehicleQuotes.length} quotes with vehicles`)
    
    multiVehicleQuotes.forEach(quote => {
      const vehicleCount = quote.vehicles.length
      const orderCount = quote.orders.length
      const ratio = orderCount / vehicleCount
      
      console.log(`📦 Quote ${quote.quoteId}: ${vehicleCount} vehicles → ${orderCount} orders (${ratio.toFixed(1)}:1 ratio)`)
      
      if (ratio < 0.8) {
        console.log(`⚠️  Quote ${quote.quoteId} may have missing orders for vehicles`)
      }
    })
    
    // Test 3: Check carrier cost data
    console.log('\n3️⃣ Testing Carrier Cost Calculation...')
    const ordersWithCarrierData = await prisma.order.findMany({
      where: {
        carrierCost: { not: null }
      },
      include: {
        assignedCarrierQuote: true
      },
      take: 5
    })
    
    console.log(`💰 Found ${ordersWithCarrierData.length} orders with carrier cost data`)
    
    ordersWithCarrierData.forEach(order => {
      console.log(`📊 Order ${order.orderId}: Customer $${order.customerPrice} | Carrier $${order.carrierCost} | Margin $${order.margin} (${order.marginPercentage}%)`)
    })
    
    // Test 4: Summary
    console.log('\n📈 Test Summary:')
    const stats = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { customerPrice: { not: null } } }),
      prisma.order.count({ where: { carrierCost: { not: null } } }),
      prisma.order.count({ where: { vehicleId: { not: null } } })
    ])
    
    console.log(`📊 Total Orders: ${stats[0]}`)
    console.log(`💵 Orders with Customer Price: ${stats[1]} (${((stats[1]/stats[0])*100).toFixed(1)}%)`)
    console.log(`🚛 Orders with Carrier Cost: ${stats[2]} (${((stats[2]/stats[0])*100).toFixed(1)}%)`)
    console.log(`🚗 Orders with Vehicle Assignment: ${stats[3]} (${((stats[3]/stats[0])*100).toFixed(1)}%)`)
    
    if (stats[1] < stats[0] * 0.8) {
      console.log('\n⚠️  Many orders missing customer price data - may need data migration')
    }
    
    if (stats[3] < stats[0] * 0.8) {
      console.log('\n⚠️  Many orders missing vehicle assignments - may indicate single-order-per-quote issue')
    }
    
    console.log('\n✅ Order system testing complete!')
    
  } catch (error) {
    console.error('❌ Test failed:', error.message)
    
    if (error.message.includes('Unknown column') || error.message.includes('does not exist')) {
      console.log('\n💡 Hint: Run the database migration first:')
      console.log('   npx prisma migrate dev --name add_order_pricing_carrier_fields')
      console.log('   npx prisma generate')
    }
  } finally {
    await prisma.$disconnect()
  }
}

testOrderFixes()