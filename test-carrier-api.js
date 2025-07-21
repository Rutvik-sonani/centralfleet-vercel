// Test script for Carrier API endpoints
async function testCarrierAPI() {
  const baseUrl = 'http://localhost:3000'
  
  console.log('🧪 Testing Carrier API endpoints...\n')
  
  try {
    // Test GET /api/admin/carriers - List all carriers
    console.log('1. Testing GET /api/admin/carriers')
    let response = await fetch(`${baseUrl}/api/admin/carriers`)
    let data = await response.json()
    console.log('Status:', response.status)
    console.log('Response:', JSON.stringify(data, null, 2))
    console.log('✅ List carriers test completed\n')
    
    // Test GET /api/admin/carriers?stats=true - Get stats
    console.log('2. Testing GET /api/admin/carriers?stats=true')
    response = await fetch(`${baseUrl}/api/admin/carriers?stats=true`)
    data = await response.json()
    console.log('Status:', response.status)
    console.log('Response:', JSON.stringify(data, null, 2))
    console.log('✅ Carrier stats test completed\n')
    
    // Test POST /api/admin/carriers - Create carrier
    console.log('3. Testing POST /api/admin/carriers')
    const newCarrier = {
      name: "Test Transport Co",
      dot_number: "DOT999999",
      mc_number: "MC-999999",
      contact_name: "Test Contact",
      contact_email: "test@testtransport.com",
      contact_phone: "(555) 999-9999",
      street_address: "123 Test Street",
      city: "Test City",
      province: "Ontario",
      postal_code: "T1T 1T1",
      insurance_expiry: "2025-12-31",
      payment_terms: "Net 30",
      equipment_types: ["Open Trailer"],
      coverage_areas: ["Ontario"],
      specialties: ["Test Transport"]
    }
    
    response = await fetch(`${baseUrl}/api/admin/carriers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(newCarrier)
    })
    data = await response.json()
    console.log('Status:', response.status)
    console.log('Response:', JSON.stringify(data, null, 2))
    
    if (data.success && data.carrier) {
      const carrierId = data.carrier.id
      console.log('✅ Create carrier test completed\n')
      
      // Test GET /api/admin/carriers/[id] - Get carrier by ID
      console.log(`4. Testing GET /api/admin/carriers/${carrierId}`)
      response = await fetch(`${baseUrl}/api/admin/carriers/${carrierId}`)
      data = await response.json()
      console.log('Status:', response.status)
      console.log('Response:', JSON.stringify(data, null, 2))
      console.log('✅ Get carrier by ID test completed\n')
      
      // Test PUT /api/admin/carriers/[id] - Update carrier
      console.log(`5. Testing PUT /api/admin/carriers/${carrierId}`)
      const updateData = {
        name: "Updated Test Transport Co",
        contact_phone: "(555) 888-8888"
      }
      
      response = await fetch(`${baseUrl}/api/admin/carriers/${carrierId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      })
      data = await response.json()
      console.log('Status:', response.status)
      console.log('Response:', JSON.stringify(data, null, 2))
      console.log('✅ Update carrier test completed\n')
      
      // Test DELETE /api/admin/carriers/[id] - Delete carrier
      console.log(`6. Testing DELETE /api/admin/carriers/${carrierId}`)
      response = await fetch(`${baseUrl}/api/admin/carriers/${carrierId}`, {
        method: 'DELETE'
      })
      data = await response.json()
      console.log('Status:', response.status)
      console.log('Response:', JSON.stringify(data, null, 2))
      console.log('✅ Delete carrier test completed\n')
    } else {
      console.log('❌ Create carrier failed, skipping dependent tests')
    }
    
    console.log('🎉 All Carrier API tests completed!')
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

// Run the test
testCarrierAPI()