// Test script to debug quote creation with real data
const fetch = require('node-fetch');

async function testQuoteCreation() {
  const baseUrl = 'http://localhost:3000';
  
  // Test data from your curl request
  const testData = {
    "user_id": 1,
    "pickup_address": "Juhapura,ahmedabad,23 2,2 323",
    "pickup_city": "Juhapura", // Fixed parsing
    "pickup_state": "Gujarat", // Fixed parsing
    "pickup_zip": "380055", // Fixed parsing
    "pickup_contact_name": "Fahim Sanghariyat",
    "pickup_contact_phone": "09558406886",
    "delivery_address": "456 Oak Street",
    "delivery_city": "Toronto", // From original data
    "delivery_state": "ON", // From original data
    "delivery_zip": "M5V 2T6", // From original data
    "delivery_contact_name": "John Smith",
    "delivery_contact_phone": "(416) 555-0123",
    "special_instructions": "xx",
    "vehicles": [
      {
        "vin": "21321312312312312",
        "year": 2024,
        "make": "Audi",
        "model": "213",
        "condition": "non-running",
        "transport_type": "enclosed"
      }
    ]
  };
  
  try {
    console.log('🔍 Testing quote creation with real data...\n');
    console.log('📊 Test data:', JSON.stringify(testData, null, 2));
    
    const response = await fetch(`${baseUrl}/api/quotes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });
    
    console.log('\n📡 Response status:', response.status);
    console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));
    
    const result = await response.json();
    console.log('📡 Response body:', JSON.stringify(result, null, 2));
    
    if (response.ok && result.success) {
      console.log('\n✅ Quote creation successful!');
      console.log(`🆔 Quote ID: ${result.quote.quote_id}`);
      console.log(`📍 Route: ${result.quote.pickup_city} → ${result.quote.delivery_city}`);
      console.log(`🚗 Vehicles: ${result.quote.vehicles?.length || 0}`);
      
      // Test fetching the created quote
      console.log('\n🔍 Testing quote retrieval...');
      const getResponse = await fetch(`${baseUrl}/api/quotes/${result.quote.quote_id}`);
      const getResult = await getResponse.json();
      
      if (getResponse.ok) {
        console.log('✅ Quote retrieval successful');
        console.log(`👤 Customer: ${getResult.quote.customer?.first_name} ${getResult.quote.customer?.last_name}`);
      } else {
        console.log('❌ Quote retrieval failed:', getResult.error);
      }
      
    } else {
      console.log('\n❌ Quote creation failed');
      console.log('Error:', result.error);
    }
    
  } catch (error) {
    console.log('\n💥 Test failed:', error.message);
    console.log('💡 Make sure the development server is running (npm run dev)');
  }
}

// Test with different address formats
async function testAddressParsing() {
  console.log('\n🔍 Testing address parsing...\n');
  
  const addresses = [
    "Juhapura,ahmedabad,23 2,2 323",
    "123 Main St, Toronto, ON, M5V 3A8",
    "456 Oak Avenue, Vancouver, BC V6B 1A1",
    "789 Test Street",
    "Simple Address"
  ];
  
  // Simulate the parsing function
  const parseAddress = (fullAddress) => {
    const parts = fullAddress.split(',').map(part => part.trim());
    
    if (parts.length >= 3) {
      const lastPart = parts[parts.length - 1];
      const secondLastPart = parts[parts.length - 2];
      
      const zipMatch = lastPart.match(/[\w\d\s-]+$/);
      if (zipMatch) {
        const zip = zipMatch[0].trim();
        const state = secondLastPart || 'Unknown';
        const city = parts.length >= 3 ? parts[parts.length - 3] : (parts.length >= 2 ? parts[0] : 'Unknown');
        const address = parts.slice(0, -2).join(', ') || fullAddress;
        
        return { 
          address: address || fullAddress, 
          city: city || 'Unknown', 
          state: state || 'Unknown', 
          zip: zip || '00000' 
        };
      }
    }
    
    if (parts.length >= 2) {
      const city = parts[0] || 'Unknown';
      const state = parts[1] || 'Unknown';
      const zip = parts[2] || '00000';
      
      return {
        address: fullAddress,
        city,
        state,
        zip
      };
    }
    
    return {
      address: fullAddress,
      city: 'To be confirmed',
      state: 'To be confirmed', 
      zip: '00000'
    };
  };
  
  addresses.forEach(addr => {
    const parsed = parseAddress(addr);
    console.log(`📍 "${addr}"`);
    console.log(`   → City: ${parsed.city}, State: ${parsed.state}, ZIP: ${parsed.zip}`);
    console.log('');
  });
}

// Main execution
if (require.main === module) {
  const command = process.argv[2];
  
  if (command === 'parse') {
    testAddressParsing();
  } else {
    testAddressParsing().then(() => testQuoteCreation());
  }
}

module.exports = { testQuoteCreation, testAddressParsing };