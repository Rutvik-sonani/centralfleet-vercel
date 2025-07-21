// Simple test for carrier creation
async function testSimpleCarrier() {
  const baseUrl = 'http://localhost:3000'
  
  console.log('🧪 Testing simple carrier creation...\n')
  
  try {
    const testCarrier = {
      name: "Simple Test Co",
      dot_number: "DOT111111", 
      mc_number: "MC-111111",
      contact_name: "John Test",
      contact_email: "john@test.com",
      contact_phone: "5551234567",
      street_address: "123 Test St",
      city: "Toronto",
      province: "Ontario", 
      postal_code: "M1M1M1",
      insurance_expiry: "2025-12-31",
      payment_terms: "Net 30",
      country: "Canada",
      equipment_types: ["Open Trailer"],
      coverage_areas: ["Ontario"],
      specialties: ["Auto Transport"]
    }
    
    console.log('Sending POST request...')
    console.log('Data:', JSON.stringify(testCarrier, null, 2))
    
    const response = await fetch(`${baseUrl}/api/admin/carriers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testCarrier)
    })
    
    const data = await response.json()
    console.log('Status:', response.status)
    console.log('Response:', JSON.stringify(data, null, 2))
    
    if (response.ok && data.success) {
      console.log('✅ Carrier created successfully!')
    } else {
      console.log('❌ Carrier creation failed')
    }
    
  } catch (error) {
    console.error('❌ Test error:', error)
  }
}

testSimpleCarrier()