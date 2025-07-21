/**
 * Test script for Carrier APIs
 * This script verifies the carrier-quote integration APIs
 */

const BASE_URL = 'http://localhost:3000';

// Test data for API calls
const testCarrierId = 'CAR-001';
const testQuoteId = 1;

async function testCarrierQuotesAPI() {
  console.log('🔍 Testing Carrier Quotes API...');
  
  try {
    // Test GET /api/admin/carriers/[id]/quotes
    const response = await fetch(`${BASE_URL}/api/admin/carriers/${testCarrierId}/quotes`);
    console.log(`GET /api/admin/carriers/${testCarrierId}/quotes:`, response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Carrier quotes API working');
      console.log('   - Total quotes:', data.total);
      console.log('   - Statistics:', data.statistics);
    } else {
      console.log('❌ Carrier quotes API failed');
    }
  } catch (error) {
    console.log('❌ Carrier quotes API error:', error.message);
  }
}

async function testQuoteCarriersAPI() {
  console.log('🔍 Testing Quote Carriers API...');
  
  try {
    // Test GET /api/admin/quotes/[id]/carriers
    const response = await fetch(`${BASE_URL}/api/admin/quotes/${testQuoteId}/carriers`);
    console.log(`GET /api/admin/quotes/${testQuoteId}/carriers:`, response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Quote carriers API working');
      console.log('   - Available carriers:', data.carriers.length);
      console.log('   - Quote info:', data.quote);
    } else {
      console.log('❌ Quote carriers API failed');
    }
  } catch (error) {
    console.log('❌ Quote carriers API error:', error.message);
  }
}

async function testCarrierQuoteCreation() {
  console.log('🔍 Testing Carrier Quote Creation...');
  
  const testData = {
    quoteId: testQuoteId,
    pricePerVehicle: 500.00,
    totalPrice: 500.00,
    responseTime: '24h',
    notes: 'Test carrier quote'
  };
  
  try {
    const response = await fetch(`${BASE_URL}/api/admin/carriers/${testCarrierId}/quotes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    });
    
    console.log(`POST /api/admin/carriers/${testCarrierId}/quotes:`, response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Carrier quote creation working');
      console.log('   - Created quote:', data.carrierQuote);
    } else {
      console.log('❌ Carrier quote creation failed');
    }
  } catch (error) {
    console.log('❌ Carrier quote creation error:', error.message);
  }
}

async function runTests() {
  console.log('🚀 Starting Carrier API Tests...\n');
  
  // Check if server is running
  try {
    const healthCheck = await fetch(`${BASE_URL}/api/health`);
    console.log('Server status:', healthCheck.status === 200 ? '✅ Running' : '❌ Not responding');
  } catch (error) {
    console.log('❌ Server not running. Please start with: npm run dev');
    return;
  }
  
  await testCarrierQuotesAPI();
  console.log('');
  await testQuoteCarriersAPI();
  console.log('');
  await testCarrierQuoteCreation();
  
  console.log('\n✅ Carrier API testing completed!');
}

// Run if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests };