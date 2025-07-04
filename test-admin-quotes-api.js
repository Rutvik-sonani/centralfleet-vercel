// Test script for admin quotes API
async function testAdminQuotesAPI() {
  const baseUrl = 'http://localhost:3001'
  
  console.log('🧪 Testing Admin Quotes API...\n')
  
  try {
    // Test 1: Get all quotes
    console.log('1. Testing GET /api/admin/quotes')
    const quotesResponse = await fetch(`${baseUrl}/api/admin/quotes`)
    const quotesData = await quotesResponse.json()
    console.log('✅ Status:', quotesResponse.status)
    console.log('📊 Response:', JSON.stringify(quotesData, null, 2))
    
    if (quotesData.success && quotesData.quotes.length > 0) {
      const testQuote = quotesData.quotes[0]
      const quoteId = testQuote.id
      
      console.log(`\n2. Testing GET /api/admin/quotes/${quoteId}`)
      const quoteResponse = await fetch(`${baseUrl}/api/admin/quotes/${quoteId}`)
      const quoteData = await quoteResponse.json()
      console.log('✅ Status:', quoteResponse.status)
      console.log('📄 Quote Details:', JSON.stringify(quoteData, null, 2))
      
      // Test 3: Update route information
      console.log(`\n3. Testing PATCH /api/admin/quotes/${quoteId} - Route Update`)
      const routeUpdate = {
        action: 'update_route',
        route: {
          pickup_address: '123 Updated Pickup St',
          pickup_city: 'Updated City',
          pickup_state: 'CA',
          pickup_zip: '90210',
          pickup_contact_name: 'John Updated',
          pickup_contact_phone: '(555) 123-4567',
          delivery_address: '456 Updated Delivery Ave',
          delivery_city: 'Delivery City',
          delivery_state: 'NY',
          delivery_zip: '10001',
          delivery_contact_name: 'Jane Updated',
          delivery_contact_phone: '(555) 987-6543'
        }
      }
      
      const routeResponse = await fetch(`${baseUrl}/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(routeUpdate)
      })
      const routeData = await routeResponse.json()
      console.log('✅ Status:', routeResponse.status)
      console.log('🛣️ Route Update Result:', JSON.stringify(routeData, null, 2))
      
      // Test 4: Update special instructions
      console.log(`\n4. Testing PATCH /api/admin/quotes/${quoteId} - Instructions Update`)
      const instructionsUpdate = {
        action: 'update_instructions',
        special_instructions: 'Updated special instructions from admin test'
      }
      
      const instructionsResponse = await fetch(`${baseUrl}/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(instructionsUpdate)
      })
      const instructionsData = await instructionsResponse.json()
      console.log('✅ Status:', instructionsResponse.status)
      console.log('📝 Instructions Update Result:', JSON.stringify(instructionsData, null, 2))
      
      // Test 5: Update pricing
      console.log(`\n5. Testing PATCH /api/admin/quotes/${quoteId} - Pricing Update`)
      const pricingUpdate = {
        action: 'update_pricing',
        pricing: {
          price_per_vehicle: 850.00,
          total_price: 1700.00,
          valid_until: '2025-02-15'
        }
      }
      
      const pricingResponse = await fetch(`${baseUrl}/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pricingUpdate)
      })
      const pricingData = await pricingResponse.json()
      console.log('✅ Status:', pricingResponse.status)
      console.log('💰 Pricing Update Result:', JSON.stringify(pricingData, null, 2))
      
      // Test 6: Update status
      console.log(`\n6. Testing PATCH /api/admin/quotes/${quoteId} - Status Update`)
      const statusUpdate = {
        action: 'update_status',
        status: 'sent',
        admin_notes: 'Quote sent to customer for review'
      }
      
      const statusResponse = await fetch(`${baseUrl}/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(statusUpdate)
      })
      const statusData = await statusResponse.json()
      console.log('✅ Status:', statusResponse.status)
      console.log('🔄 Status Update Result:', JSON.stringify(statusData, null, 2))
      
    } else {
      console.log('❌ No quotes available for testing')
    }
    
  } catch (error) {
    console.error('❌ Test Error:', error)
  }
}

// Run the test
testAdminQuotesAPI()