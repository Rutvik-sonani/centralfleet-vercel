// Test script to debug specific quote API calls
const fetch = require('node-fetch');

async function testQuoteAPI() {
  const baseUrl = 'http://localhost:3000';
  
  try {
    console.log('🔍 Testing individual quote API...\n');
    
    // Test admin quotes listing first
    console.log('📋 1. Testing admin quotes listing...');
    const listResponse = await fetch(`${baseUrl}/api/admin/quotes?limit=5`);
    const listResult = await listResponse.json();
    
    if (listResponse.ok && listResult.success) {
      console.log(`✅ Found ${listResult.quotes.length} quotes`);
      
      if (listResult.quotes.length > 0) {
        const firstQuote = listResult.quotes[0];
        console.log(`📄 First quote: ${firstQuote.quote_id} (ID: ${firstQuote.id})`);
        console.log(`👤 Customer: ${firstQuote.customer?.first_name} ${firstQuote.customer?.last_name}`);
        
        // Test individual quote
        console.log(`\n🔍 2. Testing individual quote API for ID ${firstQuote.id}...`);
        const quoteResponse = await fetch(`${baseUrl}/api/admin/quotes/${firstQuote.id}`);
        const quoteResult = await quoteResponse.json();
        
        if (quoteResponse.ok && quoteResult.success) {
          console.log('✅ Individual quote API successful');
          console.log('📊 Quote data:', JSON.stringify({
            id: quoteResult.quote.id,
            quote_id: quoteResult.quote.quote_id,
            customer: quoteResult.quote.customer,
            user_id: quoteResult.quote.user_id,
            status: quoteResult.quote.status
          }, null, 2));
        } else {
          console.log('❌ Individual quote API failed:', quoteResult.error);
        }
        
        // Test quote ID 2 specifically
        console.log('\n🔍 3. Testing quote ID 2 specifically...');
        const quote2Response = await fetch(`${baseUrl}/api/admin/quotes/2`);
        const quote2Result = await quote2Response.json();
        
        if (quote2Response.ok && quote2Result.success) {
          console.log('✅ Quote ID 2 found');
          console.log('📊 Quote 2 customer data:', JSON.stringify(quote2Result.quote.customer, null, 2));
        } else {
          console.log('❌ Quote ID 2 failed:', quote2Result.error);
        }
        
      } else {
        console.log('⚠️  No quotes found. You may need to create test data first.');
        console.log('Run: node create-test-data.js');
      }
    } else {
      console.log('❌ Admin quotes listing failed:', listResult.error);
    }
    
  } catch (error) {
    console.log('💥 Test failed:', error.message);
    console.log('💡 Make sure the development server is running (npm run dev)');
  }
}

// Also test the database directly
async function testDatabase() {
  const { Pool } = require('pg');
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/central_fleet'
  });
  
  try {
    console.log('\n🗄️  Testing database directly...\n');
    
    const client = await pool.connect();
    
    // Test the exact query used by getQuoteById
    const result = await client.query(
      `SELECT q.*, 
             u.first_name, u.last_name, u.email, u.company,
             json_agg(
               json_build_object(
                 'id', qv.id,
                 'quote_id', qv.quote_id,
                 'vin', qv.vin,
                 'year', qv.year,
                 'make', qv.make,
                 'model', qv.model,
                 'condition', qv.condition,
                 'transport_type', qv.transport_type,
                 'created_at', qv.created_at
               )
             ) FILTER (WHERE qv.id IS NOT NULL) as vehicles
       FROM quotes q
       LEFT JOIN users u ON q.user_id = u.id
       LEFT JOIN quote_vehicles qv ON q.id = qv.quote_id
       WHERE q.id = $1
       GROUP BY q.id, u.id`,
      [2]
    );
    
    if (result.rows.length > 0) {
      const quote = result.rows[0];
      console.log('✅ Database query successful');
      console.log('📊 Raw database result:');
      console.log(`   Quote ID: ${quote.quote_id}`);
      console.log(`   User ID: ${quote.user_id}`);
      console.log(`   Customer: ${quote.first_name} ${quote.last_name}`);
      console.log(`   Email: ${quote.email}`);
      console.log(`   Company: ${quote.company}`);
      console.log(`   Status: ${quote.status}`);
    } else {
      console.log('❌ No quote found with ID 2');
    }
    
    // Check all quotes
    const allQuotes = await client.query(`
      SELECT q.id, q.quote_id, q.user_id, u.first_name, u.last_name 
      FROM quotes q 
      LEFT JOIN users u ON q.user_id = u.id 
      ORDER BY q.id
    `);
    
    console.log(`\n📋 All quotes in database (${allQuotes.rows.length}):`);
    allQuotes.rows.forEach(quote => {
      console.log(`   • ID ${quote.id}: ${quote.quote_id} - ${quote.first_name} ${quote.last_name}`);
    });
    
    client.release();
    
  } catch (error) {
    console.log('❌ Database test failed:', error.message);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  testQuoteAPI().then(() => testDatabase());
}

module.exports = { testQuoteAPI, testDatabase };