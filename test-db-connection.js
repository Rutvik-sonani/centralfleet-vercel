// Simple database connection test
const { Pool } = require('pg');

async function testDatabaseConnection() {
  console.log('🔍 Testing database connection...\n');
  
  // Try different possible connection strings
  const connectionOptions = [
    process.env.DATABASE_URL,
    'postgresql://user:password@localhost:5432/central_fleet',
    'postgresql://localhost:5432/central_fleet',
    'postgresql://postgres@localhost:5432/central_fleet',
    'postgresql://postgres:password@localhost:5432/central_fleet'
  ].filter(Boolean);
  
  for (let i = 0; i < connectionOptions.length; i++) {
    const connString = connectionOptions[i];
    console.log(`🔗 Trying connection ${i + 1}: ${connString.replace(/:[^:@]*@/, ':***@')}`);
    
    try {
      const pool = new Pool({ connectionString: connString });
      const client = await pool.connect();
      
      console.log('✅ Connection successful!');
      
      // Test basic query
      const result = await client.query('SELECT NOW() as current_time');
      console.log('⏰ Database time:', result.rows[0].current_time);
      
      // Check if our tables exist
      const tables = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name
      `);
      
      console.log('📊 Tables in database:', tables.rows.map(r => r.table_name));
      
      // Check users table specifically
      try {
        const userCount = await client.query('SELECT COUNT(*) as count FROM users');
        console.log(`👥 Users count: ${userCount.rows[0].count}`);
      } catch (e) {
        console.log('❌ Users table error:', e.message);
      }
      
      // Test quote functions
      try {
        const quoteId = await client.query('SELECT generate_quote_id() as quote_id');
        console.log('🆔 Quote ID function works:', quoteId.rows[0].quote_id);
      } catch (e) {
        console.log('❌ Quote ID function error:', e.message);
      }
      
      client.release();
      await pool.end();
      
      console.log('\n🎉 Database is working correctly!');
      return true;
      
    } catch (error) {
      console.log('❌ Connection failed:', error.message);
      
      if (i === connectionOptions.length - 1) {
        console.log('\n💡 All connection attempts failed. Please check:');
        console.log('   • Is PostgreSQL running? (brew services start postgresql or pg_ctl start)');
        console.log('   • Does the database exist? (createdb central_fleet)');
        console.log('   • Are the tables created? (psql central_fleet < sql/init.sql)');
        console.log('   • Is the DATABASE_URL environment variable set correctly?');
      }
      
      continue;
    }
  }
  
  return false;
}

// Test manual quote creation
async function testManualQuoteCreation() {
  console.log('\n🧪 Testing manual quote creation...\n');
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/central_fleet'
  });
  
  try {
    const client = await pool.connect();
    
    // First ensure we have a user
    console.log('👤 Creating/finding test user...');
    const userResult = await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, company, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO UPDATE SET first_name = EXCLUDED.first_name
      RETURNING id
    `, ['test@example.com', 'hash', 'Test', 'User', 'Test Company', 'customer']);
    
    const userId = userResult.rows[0].id;
    console.log('✅ User ID:', userId);
    
    // Generate quote ID
    const quoteIdResult = await client.query('SELECT generate_quote_id() as quote_id');
    const quoteId = quoteIdResult.rows[0].quote_id;
    console.log('🆔 Generated quote ID:', quoteId);
    
    // Create quote
    console.log('📝 Creating quote...');
    const quoteResult = await client.query(`
      INSERT INTO quotes (
        quote_id, user_id, 
        pickup_address, pickup_city, pickup_state, pickup_zip,
        delivery_address, delivery_city, delivery_state, delivery_zip,
        special_instructions
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id
    `, [
      quoteId, userId,
      'Test Pickup Address', 'Test City', 'Test State', '12345',
      'Test Delivery Address', 'Test City 2', 'Test State 2', '67890',
      'Test quote creation'
    ]);
    
    const dbQuoteId = quoteResult.rows[0].id;
    console.log('✅ Quote created with DB ID:', dbQuoteId);
    
    // Add a vehicle
    console.log('🚗 Adding vehicle...');
    await client.query(`
      INSERT INTO quote_vehicles (quote_id, vin, year, make, model, condition, transport_type)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [dbQuoteId, 'TEST123456789', 2023, 'Test Make', 'Test Model', 'running', 'open']);
    
    console.log('✅ Vehicle added successfully');
    
    client.release();
    console.log('\n🎉 Manual quote creation successful!');
    return true;
    
  } catch (error) {
    console.log('❌ Manual quote creation failed:', error.message);
    console.log('Error details:', error);
    return false;
  } finally {
    await pool.end();
  }
}

// Main execution
if (require.main === module) {
  testDatabaseConnection()
    .then(success => {
      if (success) {
        return testManualQuoteCreation();
      }
      return false;
    })
    .then(success => {
      if (success) {
        console.log('\n🚀 Database is ready for quote creation!');
        console.log('   You can now test the quote-request form.');
      } else {
        console.log('\n🔧 Database setup needed before quote creation will work.');
      }
    })
    .catch(console.error);
}

module.exports = { testDatabaseConnection, testManualQuoteCreation };