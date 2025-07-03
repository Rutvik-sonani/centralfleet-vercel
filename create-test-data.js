// Script to create test data for quotes module
const { Pool } = require('pg');

async function createTestData() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/central_fleet'
  });
  
  try {
    console.log('🔧 Creating test data for quotes module...\n');
    
    const client = await pool.connect();
    
    // Create a test user first if not exists
    console.log('👤 Creating test user...');
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, company, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET 
         first_name = EXCLUDED.first_name,
         last_name = EXCLUDED.last_name,
         company = EXCLUDED.company
       RETURNING id`,
      ['john.doe@example.com', '$2a$10$dummy.hash.value', 'John', 'Doe', 'Test Company Inc.', 'customer']
    );
    
    const userId = userResult.rows[0].id;
    console.log(`✅ Test user created/updated with ID: ${userId}`);
    
    // Create test quotes
    console.log('\n📋 Creating test quotes...');
    
    for (let i = 1; i <= 3; i++) {
      // Generate quote ID
      const quoteIdResult = await client.query('SELECT generate_quote_id() as quote_id');
      const quoteId = quoteIdResult.rows[0].quote_id;
      
      // Insert quote
      const quoteResult = await client.query(
        `INSERT INTO quotes (
          quote_id, user_id, status,
          pickup_address, pickup_city, pickup_state, pickup_zip,
          pickup_contact_name, pickup_contact_phone,
          delivery_address, delivery_city, delivery_state, delivery_zip,
          delivery_contact_name, delivery_contact_phone,
          special_instructions, price_per_vehicle, total_price, valid_until
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
        RETURNING id`,
        [
          quoteId,
          userId,
          i === 1 ? 'requested' : i === 2 ? 'sent' : 'accepted',
          `${123 + i} Main Street`,
          'Toronto',
          'ON',
          'M5V 3A8',
          'John Pickup',
          '(416) 555-0123',
          `${456 + i} Oak Avenue`,
          'Vancouver',
          'BC',
          'V6B 1A1',
          'Jane Delivery',
          '(604) 555-0456',
          `Test quote ${i} - special handling required`,
          1200 + (i * 100),
          1200 + (i * 100),
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 30 days from now
        ]
      );
      
      const quoteDbId = quoteResult.rows[0].id;
      
      // Add test vehicles
      await client.query(
        `INSERT INTO quote_vehicles (quote_id, vin, year, make, model, condition, transport_type)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [quoteDbId, `1HGBH41JXMN10918${i}`, 2020 + i, 'Honda', 'Civic', 'running', 'open']
      );
      
      console.log(`✅ Created quote ${quoteId} (DB ID: ${quoteDbId}) with status: ${i === 1 ? 'requested' : i === 2 ? 'sent' : 'accepted'}`);
    }
    
    client.release();
    
    console.log('\n🎉 Test data creation completed successfully!');
    console.log('\n📊 Test data summary:');
    console.log('• 1 test user: john.doe@example.com');
    console.log('• 3 test quotes with different statuses');
    console.log('• 3 test vehicles');
    console.log('\n🌐 You can now test:');
    console.log('• Admin panel: http://localhost:3000/admin/quotes');
    console.log('• User panel: http://localhost:3000/quotes');
    console.log('• Individual quote: http://localhost:3000/admin/quotes/1');
    
  } catch (error) {
    console.error('❌ Error creating test data:', error.message);
    
    if (error.message.includes('relation') && error.message.includes('does not exist')) {
      console.log('\n💡 It looks like the database tables don\'t exist yet.');
      console.log('Please run the database schema first:');
      console.log('   psql your_database < sql/init.sql');
    }
  } finally {
    await pool.end();
  }
}

// Check existing data
async function checkExistingData() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/central_fleet'
  });
  
  try {
    console.log('🔍 Checking existing data...\n');
    
    const client = await pool.connect();
    
    // Check users
    const usersResult = await client.query('SELECT COUNT(*) as count FROM users');
    console.log(`👥 Users in database: ${usersResult.rows[0].count}`);
    
    // Check quotes
    const quotesResult = await client.query(`
      SELECT q.id, q.quote_id, q.status, u.first_name, u.last_name, u.email
      FROM quotes q
      LEFT JOIN users u ON q.user_id = u.id
      ORDER BY q.id
    `);
    
    console.log(`📋 Quotes in database: ${quotesResult.rows.length}`);
    
    quotesResult.rows.forEach(quote => {
      console.log(`   • Quote ${quote.quote_id} (ID: ${quote.id}): ${quote.status} - ${quote.first_name} ${quote.last_name} (${quote.email})`);
    });
    
    client.release();
    
  } catch (error) {
    console.error('❌ Error checking data:', error.message);
  } finally {
    await pool.end();
  }
}

// Run based on command line argument
if (require.main === module) {
  const command = process.argv[2];
  
  if (command === 'check') {
    checkExistingData();
  } else {
    createTestData();
  }
}

module.exports = { createTestData, checkExistingData };