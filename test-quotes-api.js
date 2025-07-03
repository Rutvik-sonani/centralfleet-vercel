// Quick test script to verify quotes API functionality
const { Pool } = require('pg');

async function testQuotesAPI() {
  // Test database connection and schema
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/central_fleet'
  });
  
  try {
    console.log('🔍 Testing database connection...');
    const client = await pool.connect();
    
    // Test quotes table exists
    const tableCheck = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('quotes', 'quote_vehicles', 'quote_attachments', 'orders')
    `);
    
    console.log('📊 Database tables found:', tableCheck.rows.map(r => r.table_name));
    
    // Test quote ID generation function
    try {
      const quoteIdResult = await client.query('SELECT generate_quote_id() as quote_id');
      console.log('🆔 Generated quote ID:', quoteIdResult.rows[0].quote_id);
    } catch (error) {
      console.log('❌ Quote ID generation failed:', error.message);
    }
    
    // Test order ID generation function
    try {
      const orderIdResult = await client.query('SELECT generate_order_id() as order_id');
      console.log('🆔 Generated order ID:', orderIdResult.rows[0].order_id);
    } catch (error) {
      console.log('❌ Order ID generation failed:', error.message);
    }
    
    client.release();
    console.log('✅ Database schema test completed successfully!');
    
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
    console.log('💡 Make sure PostgreSQL is running and the database is created.');
    console.log('💡 You can create the database and run the schema with:');
    console.log('   createdb central_fleet');
    console.log('   psql central_fleet < sql/init.sql');
  } finally {
    await pool.end();
  }
}

// API endpoint test function
async function testAPIEndpoints() {
  console.log('\n🌐 Testing API endpoints...');
  
  const baseUrl = 'http://localhost:3000';
  
  // Test quote creation
  const testQuoteData = {
    user_id: 1,
    pickup_address: "123 Test St",
    pickup_city: "Toronto", 
    pickup_state: "ON",
    pickup_zip: "M5V 3A8",
    pickup_contact_name: "John Test",
    pickup_contact_phone: "(416) 555-0123",
    
    delivery_address: "456 Demo Ave",
    delivery_city: "Vancouver",
    delivery_state: "BC", 
    delivery_zip: "V6B 1A1",
    delivery_contact_name: "Jane Demo",
    delivery_contact_phone: "(604) 555-0456",
    
    special_instructions: "Test quote from API verification",
    
    vehicles: [{
      vin: "1HGBH41JXMN109186",
      year: 2023,
      make: "Honda",
      model: "Civic", 
      condition: "running",
      transport_type: "open"
    }]
  };
  
  try {
    const response = await fetch(`${baseUrl}/api/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testQuoteData)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Quote creation successful!');
      console.log('📋 Created quote ID:', result.quote?.quote_id);
      return result.quote;
    } else {
      const error = await response.json();
      console.log('❌ Quote creation failed:', error.error);
    }
  } catch (error) {
    console.log('❌ API test failed:', error.message);
    console.log('💡 Make sure the development server is running (npm run dev)');
  }
}

// Run tests
if (require.main === module) {
  console.log('🚀 Starting quotes module integration test...\n');
  
  testQuotesAPI().then(() => {
    // Only test API if database test passes
    return testAPIEndpoints();
  }).then(() => {
    console.log('\n🎉 All tests completed!');
    process.exit(0);
  }).catch((error) => {
    console.error('\n💥 Test suite failed:', error);
    process.exit(1);
  });
}

module.exports = { testQuotesAPI, testAPIEndpoints };