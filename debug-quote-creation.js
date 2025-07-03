// Debug script to test quote creation step by step
const { Pool } = require('pg');
const fetch = require('node-fetch');

async function checkDatabase() {
  console.log('🔍 Checking database connection and tables...\n');
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/central_fleet'
  });
  
  try {
    const client = await pool.connect();
    
    // Check if tables exist
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('quotes', 'quote_vehicles', 'users')
    `);
    
    console.log('📊 Database tables found:', tablesResult.rows.map(r => r.table_name));
    
    // Check if users table has data
    const usersResult = await client.query('SELECT COUNT(*) as count FROM users');
    console.log(`👥 Users in database: ${usersResult.rows[0].count}`);
    
    // Test quote ID generation
    try {
      const quoteIdResult = await client.query('SELECT generate_quote_id() as quote_id');
      console.log('🆔 Quote ID generation works:', quoteIdResult.rows[0].quote_id);
    } catch (error) {
      console.log('❌ Quote ID generation failed:', error.message);
    }
    
    client.release();
    return true;
    
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
    return false;
  } finally {
    await pool.end();
  }
}

async function testSimpleAPI() {
  console.log('\n🧪 Testing simple API endpoint...\n');
  
  const testData = {
    "user_id": 1,
    "pickup_address": "Juhapura, Ahmedabad, Gujarat",
    "pickup_city": "Ahmedabad",
    "pickup_state": "Gujarat",
    "pickup_zip": "380055",
    "pickup_contact_name": "Fahim Sanghariyat",
    "pickup_contact_phone": "09558406886",
    "delivery_address": "Downtown Toronto, Ontario",
    "delivery_city": "Toronto",
    "delivery_state": "Ontario",
    "delivery_zip": "M5V 2T6",
    "delivery_contact_name": "Test Delivery",
    "delivery_contact_phone": "(416) 555-0123",
    "special_instructions": "Test quote creation",
    "vehicles": [
      {
        "vin": "TEST123456789",
        "year": 2023,
        "make": "Audi",
        "model": "A4",
        "condition": "running",
        "transport_type": "enclosed"
      }
    ]
  };
  
  try {
    const response = await fetch('http://localhost:3000/api/quotes/simple', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });
    
    console.log('📡 Response status:', response.status);
    
    const result = await response.json();
    console.log('📡 Response:', JSON.stringify(result, null, 2));
    
    if (response.ok && result.success) {
      console.log('\n✅ Simple API test successful!');
      console.log(`🆔 Created quote: ${result.quote.quote_id}`);
      return result.quote;
    } else {
      console.log('\n❌ Simple API test failed');
      return null;
    }
    
  } catch (error) {
    console.log('\n💥 Simple API test error:', error.message);
    return null;
  }
}

async function testOriginalAPI() {
  console.log('\n🧪 Testing original API endpoint...\n');
  
  const testData = {
    "user_id": 1,
    "pickup_address": "Juhapura, Ahmedabad",
    "pickup_city": "Ahmedabad",
    "pickup_state": "Gujarat", 
    "pickup_zip": "380055",
    "pickup_contact_name": "Fahim Sanghariyat",
    "pickup_contact_phone": "09558406886",
    "delivery_address": "Toronto, Ontario",
    "delivery_city": "Toronto",
    "delivery_state": "Ontario",
    "delivery_zip": "M5V 2T6",
    "delivery_contact_name": "Test Delivery",
    "delivery_contact_phone": "(416) 555-0123",
    "special_instructions": "Test original API",
    "vehicles": [
      {
        "vin": "ORIGINAL123456789",
        "year": 2023,
        "make": "BMW",
        "model": "X5",
        "condition": "running",
        "transport_type": "open"
      }
    ]
  };
  
  try {
    const response = await fetch('http://localhost:3000/api/quotes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });
    
    console.log('📡 Response status:', response.status);
    
    const result = await response.json();
    console.log('📡 Response:', JSON.stringify(result, null, 2));
    
    if (response.ok && result.success) {
      console.log('\n✅ Original API test successful!');
      console.log(`🆔 Created quote: ${result.quote.quote_id}`);
      return result.quote;
    } else {
      console.log('\n❌ Original API test failed');
      return null;
    }
    
  } catch (error) {
    console.log('\n💥 Original API test error:', error.message);
    return null;
  }
}

// Main execution
async function runDiagnostics() {
  console.log('🚀 Starting quote creation diagnostics...\n');
  
  // Step 1: Check database
  const dbOk = await checkDatabase();
  
  if (!dbOk) {
    console.log('\n💡 Database issues found. Please ensure:');
    console.log('   • PostgreSQL is running');
    console.log('   • Database exists: central_fleet');
    console.log('   • Schema is loaded: psql central_fleet < sql/init.sql');
    console.log('   • DATABASE_URL environment variable is set');
    return;
  }
  
  // Step 2: Test simple API
  const simpleResult = await testSimpleAPI();
  
  // Step 3: Test original API
  const originalResult = await testOriginalAPI();
  
  // Summary
  console.log('\n📋 Summary:');
  console.log(`   Database: ${dbOk ? '✅' : '❌'}`);
  console.log(`   Simple API: ${simpleResult ? '✅' : '❌'}`);
  console.log(`   Original API: ${originalResult ? '✅' : '❌'}`);
  
  if (simpleResult || originalResult) {
    console.log('\n🎉 Quote creation is working!');
    console.log('   You can now use the quote-request form.');
  } else {
    console.log('\n🔧 Troubleshooting needed:');
    console.log('   • Check server console logs for detailed errors');
    console.log('   • Verify database connection and schema');
    console.log('   • Test with: node debug-quote-creation.js');
  }
}

if (require.main === module) {
  runDiagnostics().catch(console.error);
}

module.exports = { checkDatabase, testSimpleAPI, testOriginalAPI };