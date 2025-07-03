// Admin API functionality test script
const fetch = require('node-fetch');

const baseUrl = 'http://localhost:3000';

async function testAdminQuotesAPI() {
  console.log('🔧 Testing Admin Quotes API endpoints...\n');

  try {
    // Test 1: Get all quotes (admin view)
    console.log('📋 Test 1: Get all quotes...');
    const allQuotesResponse = await fetch(`${baseUrl}/api/admin/quotes`);
    const allQuotesResult = await allQuotesResponse.json();
    
    if (allQuotesResponse.ok && allQuotesResult.success) {
      console.log('✅ Admin quotes listing successful');
      console.log(`   📊 Found ${allQuotesResult.total} quotes`);
      console.log(`   📋 Returned ${allQuotesResult.quotes.length} quotes in this page`);
    } else {
      console.log('❌ Admin quotes listing failed:', allQuotesResult.error || 'Unknown error');
    }

    // Test 2: Get quote statistics
    console.log('\n📊 Test 2: Get quote statistics...');
    const statsResponse = await fetch(`${baseUrl}/api/admin/quotes?stats=true`);
    const statsResult = await statsResponse.json();
    
    if (statsResponse.ok && statsResult.success) {
      console.log('✅ Quote statistics retrieval successful');
      console.log(`   📈 Total quotes: ${statsResult.stats.total_quotes}`);
      console.log(`   ⏳ Pending quotes: ${statsResult.stats.pending_quotes}`);
      console.log(`   💰 Total revenue: $${statsResult.stats.total_revenue.toLocaleString()}`);
      console.log(`   📅 Quotes this month: ${statsResult.stats.quotes_this_month}`);
    } else {
      console.log('❌ Quote statistics failed:', statsResult.error || 'Unknown error');
    }

    // Test 3: Filter quotes by status
    console.log('\n🔍 Test 3: Filter quotes by status...');
    const filteredResponse = await fetch(`${baseUrl}/api/admin/quotes?status=requested`);
    const filteredResult = await filteredResponse.json();
    
    if (filteredResponse.ok && filteredResult.success) {
      console.log('✅ Quote filtering successful');
      console.log(`   🔍 Found ${filteredResult.quotes.length} requested quotes`);
    } else {
      console.log('❌ Quote filtering failed:', filteredResult.error || 'Unknown error');
    }

    // Test 4: Search quotes
    console.log('\n🔎 Test 4: Search quotes...');
    const searchResponse = await fetch(`${baseUrl}/api/admin/quotes?search=test`);
    const searchResult = await searchResponse.json();
    
    if (searchResponse.ok && searchResult.success) {
      console.log('✅ Quote search successful');
      console.log(`   🔍 Found ${searchResult.quotes.length} quotes matching "test"`);
    } else {
      console.log('❌ Quote search failed:', searchResult.error || 'Unknown error');
    }

    // Test 5: Get specific quote details (if any quotes exist)
    if (allQuotesResult.success && allQuotesResult.quotes.length > 0) {
      const testQuoteId = allQuotesResult.quotes[0].id;
      console.log(`\n👁️  Test 5: Get quote details for ID ${testQuoteId}...`);
      
      const quoteResponse = await fetch(`${baseUrl}/api/admin/quotes/${testQuoteId}`);
      const quoteResult = await quoteResponse.json();
      
      if (quoteResponse.ok && quoteResult.success) {
        console.log('✅ Quote details retrieval successful');
        console.log(`   🆔 Quote ID: ${quoteResult.quote.quote_id}`);
        console.log(`   👤 Customer: ${quoteResult.quote.customer?.first_name} ${quoteResult.quote.customer?.last_name}`);
        console.log(`   📍 Route: ${quoteResult.quote.pickup_city} → ${quoteResult.quote.delivery_city}`);
        console.log(`   🚗 Vehicles: ${quoteResult.quote.vehicles?.length || 0}`);
      } else {
        console.log('❌ Quote details failed:', quoteResult.error || 'Unknown error');
      }

      // Test 6: Update quote status (admin operation)
      console.log(`\n✏️  Test 6: Update quote status for ID ${testQuoteId}...`);
      
      const statusUpdateResponse = await fetch(`${baseUrl}/api/admin/quotes/${testQuoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_status',
          status: 'sent',
          admin_notes: 'Status updated by admin API test'
        })
      });
      
      const statusUpdateResult = await statusUpdateResponse.json();
      
      if (statusUpdateResponse.ok && statusUpdateResult.success) {
        console.log('✅ Quote status update successful');
        console.log(`   🔄 New status: ${statusUpdateResult.quote.status}`);
      } else {
        console.log('❌ Quote status update failed:', statusUpdateResult.error || 'Unknown error');
      }

      // Test 7: Update quote pricing (admin operation)
      console.log(`\n💰 Test 7: Update quote pricing for ID ${testQuoteId}...`);
      
      const pricingUpdateResponse = await fetch(`${baseUrl}/api/admin/quotes/${testQuoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_pricing',
          pricing: {
            price_per_vehicle: 1200.00,
            total_price: 1200.00,
            valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 30 days from now
          }
        })
      });
      
      const pricingUpdateResult = await pricingUpdateResponse.json();
      
      if (pricingUpdateResponse.ok && pricingUpdateResult.success) {
        console.log('✅ Quote pricing update successful');
        console.log(`   💵 New price: $${pricingUpdateResult.quote.total_price?.toLocaleString()}`);
      } else {
        console.log('❌ Quote pricing update failed:', pricingUpdateResult.error || 'Unknown error');
      }
    } else {
      console.log('\n⚠️  Skipping individual quote tests - no quotes found');
    }

    // Test 8: Bulk status update
    if (allQuotesResult.success && allQuotesResult.quotes.length >= 2) {
      const testQuoteIds = allQuotesResult.quotes.slice(0, 2).map(q => q.id);
      console.log(`\n📦 Test 8: Bulk update ${testQuoteIds.length} quotes...`);
      
      const bulkUpdateResponse = await fetch(`${baseUrl}/api/admin/quotes`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk_update_status',
          quote_ids: testQuoteIds,
          status: 'sent',
          admin_notes: 'Bulk updated by admin API test'
        })
      });
      
      const bulkUpdateResult = await bulkUpdateResponse.json();
      
      if (bulkUpdateResponse.ok && bulkUpdateResult.success) {
        console.log('✅ Bulk quote update successful');
        console.log(`   📊 Updated ${bulkUpdateResult.updated_count} quotes`);
      } else {
        console.log('❌ Bulk quote update failed:', bulkUpdateResult.error || 'Unknown error');
      }
    } else {
      console.log('\n⚠️  Skipping bulk update test - need at least 2 quotes');
    }

  } catch (error) {
    console.log('💥 Admin API test suite failed:', error.message);
    console.log('💡 Make sure the development server is running (npm run dev)');
  }
}

// Test admin UI endpoints
async function testAdminUIEndpoints() {
  console.log('\n🌐 Testing Admin UI endpoints...\n');

  const adminEndpoints = [
    { name: 'Admin Dashboard', url: '/admin' },
    { name: 'Admin Quotes List', url: '/admin/quotes' },
    { name: 'Admin Quote Details', url: '/admin/quotes/1' }
  ];

  for (const endpoint of adminEndpoints) {
    try {
      console.log(`🔍 Testing ${endpoint.name}...`);
      const response = await fetch(`${baseUrl}${endpoint.url}`);
      
      if (response.ok) {
        console.log(`✅ ${endpoint.name} accessible`);
      } else {
        console.log(`❌ ${endpoint.name} failed (${response.status})`);
      }
    } catch (error) {
      console.log(`❌ ${endpoint.name} error:`, error.message);
    }
  }
}

// Run admin tests
if (require.main === module) {
  console.log('🚀 Starting Admin Quotes Management Test Suite...\n');
  
  testAdminQuotesAPI()
    .then(() => testAdminUIEndpoints())
    .then(() => {
      console.log('\n🎉 Admin functionality test completed!');
      console.log('\n📋 Admin URLs:');
      console.log('   🏠 Dashboard: http://localhost:3000/admin');
      console.log('   📄 Quotes:    http://localhost:3000/admin/quotes');
      console.log('\n🔧 Admin Features Available:');
      console.log('   • View all quotes from all customers');
      console.log('   • Filter and search quotes');
      console.log('   • Update quote status and pricing');
      console.log('   • Bulk operations on multiple quotes');
      console.log('   • View detailed quote information');
      console.log('   • Delete quotes');
      console.log('   • View system statistics');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Admin test suite failed:', error);
      process.exit(1);
    });
}

module.exports = { testAdminQuotesAPI, testAdminUIEndpoints };