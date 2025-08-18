const { updateOrderCarrier } = require('./lib/admin/orders.ts')

async function fixOrder7() {
  try {
    console.log('🔧 Fixing Order 7 - Assigning carrier to populate per-vehicle costs')
    console.log('=' .repeat(60))
    
    // Update order 7 with the Auto Transport carrier
    const result = await updateOrderCarrier(7, {
      carrier_name: 'Auto Transport',
      carrier_id: 'CAR-1755506745496',
    })

    if (result) {
      console.log('✅ Order 7 updated successfully!')
      console.log('Updated carrier cost:', result.carrierCost || result.carrier_cost)
      console.log('Updated margin:', result.margin)
      console.log('Updated margin percentage:', result.marginPercentage || result.margin_percentage)
    } else {
      console.log('❌ Failed to update order 7')
    }

  } catch (error) {
    console.error('Error fixing order 7:', error)
  }
}

fixOrder7()