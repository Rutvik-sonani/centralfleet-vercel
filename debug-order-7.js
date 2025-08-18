const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function debugOrder7() {
  try {
    console.log('🔍 Debugging Order 7 - Carrier Cost Calculation Issue')
    console.log('=' .repeat(60))
    
    // Get order 7 with all related data
    const order = await prisma.order.findUnique({
      where: { id: 7 },
      include: {
        user: true,
        quote: {
          include: {
            vehicles: true,
            carrierQuotes: {
              include: {
                carrier: true
              }
            }
          }
        },
        vehicle: true,
        assignedCarrierQuote: {
          include: {
            carrier: true
          }
        }
      }
    })

    if (!order) {
      console.log('❌ Order 7 not found')
      return
    }

    console.log('📋 Order 7 Data:')
    console.log('Order ID:', order.orderId)
    console.log('Status:', order.status)
    console.log('Customer Price:', order.customerPrice)
    console.log('Price Per Vehicle:', order.pricePerVehicle)
    console.log('Carrier Cost:', order.carrierCost)
    console.log('Carrier Cost Per Vehicle:', order.carrierCostPerVehicle)
    console.log('Margin:', order.margin)
    console.log('Margin Percentage:', order.marginPercentage)
    console.log('Assigned Carrier Quote ID:', order.assignedCarrierQuoteId)
    console.log('Carrier Selection Method:', order.carrierSelectionMethod)
    console.log('')

    console.log('🚗 Associated Vehicle:')
    if (order.vehicle) {
      console.log(`${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}`)
    } else {
      console.log('No vehicle associated with this order')
    }
    console.log('')

    console.log('📄 Quote Data:')
    console.log('Quote ID:', order.quote.quoteId)
    console.log('Total Price:', order.quote.totalPrice)
    console.log('Price Per Vehicle:', order.quote.pricePerVehicle)
    console.log('Vehicle Count:', order.quote.vehicles.length)
    console.log('')

    console.log('🚛 Carrier Quotes:')
    for (const carrierQuote of order.quote.carrierQuotes) {
      console.log(`Carrier Quote ID: ${carrierQuote.id}`)
      console.log(`Carrier: ${carrierQuote.carrier.name}`)
      console.log(`Carrier Amount: $${carrierQuote.carrierAmount}`)
      console.log(`Status: ${carrierQuote.status}`)
      console.log(`Assigned to Quote: ${carrierQuote.assignedToQuote}`)
      console.log('---')
    }

    console.log('🧮 Expected Calculation:')
    if (order.quote.carrierQuotes.length > 0) {
      const selectedCarrierQuote = order.quote.carrierQuotes.find(cq => 
        cq.id === order.assignedCarrierQuoteId || cq.assignedToQuote
      ) || order.quote.carrierQuotes[0]
      
      const totalCarrierCost = Number(selectedCarrierQuote.carrierAmount)
      const vehicleCount = order.quote.vehicles.length
      const expectedPerVehicleCost = Math.round(totalCarrierCost / vehicleCount)
      
      console.log(`Total Carrier Cost: $${totalCarrierCost}`)
      console.log(`Vehicle Count: ${vehicleCount}`)
      console.log(`Expected Per-Vehicle Cost: $${expectedPerVehicleCost}`)
      console.log(`Current Stored Carrier Cost: $${order.carrierCost}`)
      console.log(`Current Stored Per-Vehicle Cost: $${order.carrierCostPerVehicle}`)
      
      if (order.carrierCost !== expectedPerVehicleCost) {
        console.log('❌ MISMATCH: Stored carrier cost does not match expected per-vehicle cost!')
      } else {
        console.log('✅ Stored carrier cost matches expected per-vehicle cost')
      }
    }

  } catch (error) {
    console.error('Error debugging order 7:', error)
  } finally {
    await prisma.$disconnect()
  }
}

debugOrder7()