// Script to fix quote status and enable accept/decline actions
const { Pool } = require('pg');

async function fixQuoteStatus() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/central_fleet'
  });
  
  try {
    console.log('🔧 Fixing quote status to enable accept/decline actions...\n');
    
    const client = await pool.connect();
    
    // First, let's check the current status of QTE-20250702-0001
    console.log('🔍 Checking current quote status...');
    const checkResult = await client.query(
      `SELECT q.*, u.first_name, u.last_name 
       FROM quotes q 
       LEFT JOIN users u ON q.user_id = u.id 
       WHERE q.quote_id = $1`,
      ['QTE-20250702-0001']
    );
    
    if (checkResult.rows.length === 0) {
      console.log('❌ Quote QTE-20250702-0001 not found');
      console.log('\n💡 Available quotes:');
      
      const allQuotes = await client.query(
        `SELECT quote_id, status FROM quotes ORDER BY created_at DESC LIMIT 5`
      );
      
      allQuotes.rows.forEach(quote => {
        console.log(`   • ${quote.quote_id}: ${quote.status}`);
      });
      
    } else {
      const quote = checkResult.rows[0];
      console.log(`✅ Found quote: ${quote.quote_id}`);
      console.log(`   Current status: ${quote.status}`);
      console.log(`   Customer: ${quote.first_name} ${quote.last_name}`);
      
      if (quote.status === 'requested') {
        console.log('\n🔄 Updating quote status to "sent" to enable accept/decline...');
        
        // Update status to "sent" and add pricing
        const updateResult = await client.query(
          `UPDATE quotes 
           SET status = 'sent', 
               sent_at = CURRENT_TIMESTAMP,
               price_per_vehicle = 1200.00,
               total_price = 1200.00,
               valid_until = $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE quote_id = $2
           RETURNING *`,
          [
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
            'QTE-20250702-0001'
          ]
        );
        
        if (updateResult.rows.length > 0) {
          console.log('✅ Quote status updated successfully!');
          console.log(`   New status: ${updateResult.rows[0].status}`);
          console.log(`   Price: $${updateResult.rows[0].total_price}`);
          console.log(`   Valid until: ${updateResult.rows[0].valid_until}`);
          
          console.log('\n🎉 Quote is now ready for customer action!');
          console.log('   ✓ Accept/Decline buttons should now be visible');
          console.log('   ✓ Pricing information is displayed');
          console.log(`   ✓ Visit: http://localhost:3000/quotes/${quote.quote_id}`);
        }
        
      } else if (quote.status === 'sent') {
        console.log('✅ Quote is already in "sent" status - accept/decline should be available');
        
        // Check if pricing is set
        if (!quote.total_price) {
          console.log('💰 Adding pricing information...');
          await client.query(
            `UPDATE quotes 
             SET price_per_vehicle = 1200.00,
                 total_price = 1200.00,
                 valid_until = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE quote_id = $2`,
            [
              new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              'QTE-20250702-0001'
            ]
          );
          console.log('✅ Pricing added');
        }
        
      } else {
        console.log(`ℹ️  Quote has status "${quote.status}" - this may affect available actions`);
      }
    }
    
    client.release();
    
  } catch (error) {
    console.error('❌ Error fixing quote status:', error.message);
  } finally {
    await pool.end();
  }
}

// Function to create a test quote in "sent" status
async function createTestQuoteWithSentStatus() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/central_fleet'
  });
  
  try {
    console.log('🔧 Creating a test quote with "sent" status...\n');
    
    const client = await pool.connect();
    
    // Get or create a test user
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, company, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET 
         first_name = EXCLUDED.first_name
       RETURNING id`,
      ['test.customer@example.com', '$2a$10$dummy.hash', 'Test', 'Customer', 'Test Company', 'customer']
    );
    
    const userId = userResult.rows[0].id;
    
    // Generate quote ID
    const quoteIdResult = await client.query('SELECT generate_quote_id() as quote_id');
    const quoteId = quoteIdResult.rows[0].quote_id;
    
    // Create quote with "sent" status and pricing
    const quoteResult = await client.query(
      `INSERT INTO quotes (
        quote_id, user_id, status,
        pickup_address, pickup_city, pickup_state, pickup_zip,
        pickup_contact_name, pickup_contact_phone,
        delivery_address, delivery_city, delivery_state, delivery_zip,
        delivery_contact_name, delivery_contact_phone,
        special_instructions, price_per_vehicle, total_price, valid_until,
        sent_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, CURRENT_TIMESTAMP)
      RETURNING *`,
      [
        quoteId, userId, 'sent',
        '789 Test Street', 'Toronto', 'ON', 'M5V 3A8',
        'Test Pickup', '(416) 555-0123',
        '456 Test Avenue', 'Vancouver', 'BC', 'V6B 1A1', 
        'Test Delivery', '(604) 555-0456',
        'Ready for customer acceptance - test quote',
        1500.00, 1500.00,
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      ]
    );
    
    const quote = quoteResult.rows[0];
    
    // Add a test vehicle
    await client.query(
      `INSERT INTO quote_vehicles (quote_id, vin, year, make, model, condition, transport_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [quote.id, '1HGTEST123456789', 2023, 'Toyota', 'Camry', 'running', 'open']
    );
    
    console.log('✅ Test quote created successfully!');
    console.log(`   Quote ID: ${quote.quote_id}`);
    console.log(`   Status: ${quote.status}`);
    console.log(`   Price: $${quote.total_price}`);
    console.log(`   Customer: Test Customer`);
    console.log('\n🎯 This quote is ready for testing accept/decline functionality!');
    console.log(`   Visit: http://localhost:3000/quotes/${quote.quote_id}`);
    
    client.release();
    
  } catch (error) {
    console.error('❌ Error creating test quote:', error.message);
  } finally {
    await pool.end();
  }
}

// Run based on command line argument
if (require.main === module) {
  const command = process.argv[2];
  
  if (command === 'create') {
    createTestQuoteWithSentStatus();
  } else {
    fixQuoteStatus();
  }
}

module.exports = { fixQuoteStatus, createTestQuoteWithSentStatus };