const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function testQuoteCreation() {
  console.log('🧪 Testing Prisma quote creation...\n')

  try {
    // Test data
    const testData = {
      user_id: 1,
      pickup_address: "Juhapura, Ahmedabad, Gujarat",
      pickup_city: "Ahmedabad",
      pickup_state: "Gujarat",
      pickup_zip: "380055",
      pickup_contact_name: "Fahim Sanghariyat",
      pickup_contact_phone: "09558406886",
      delivery_address: "Downtown Toronto, Ontario",
      delivery_city: "Toronto",
      delivery_state: "Ontario",
      delivery_zip: "M5V 2T6",
      delivery_contact_name: "Test Delivery",
      delivery_contact_phone: "(416) 555-0123",
      special_instructions: "Test Prisma quote creation",
      vehicles: [
        {
          vin: "PRISMA123456789",
          year: 2023,
          make: "Audi",
          model: "A4",
          condition: "running",
          transport_type: "enclosed"
        }
      ]
    }

    console.log('📝 Creating quote with test data...')

    // Import and use the createQuote function
    const { createQuote } = require('./lib/quotes')
    const quote = await createQuote(testData)

    if (quote) {
      console.log('✅ Quote created successfully!')
      console.log(`🆔 Quote ID: ${quote.quote_id}`)
      console.log(`👤 User ID: ${quote.user_id}`)
      console.log(`📍 From: ${quote.pickup_city}, ${quote.pickup_state}`)
      console.log(`📍 To: ${quote.delivery_city}, ${quote.delivery_state}`)
      console.log(`🚗 Vehicles: ${quote.vehicles?.length || 0}`)
      
      if (quote.vehicles && quote.vehicles.length > 0) {
        quote.vehicles.forEach((vehicle, index) => {
          console.log(`   ${index + 1}. ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.condition}, ${vehicle.transport_type})`)
        })
      }
    } else {
      console.log('❌ Quote creation failed')
    }

    // Test fetching the quote
    console.log('\n📖 Testing quote retrieval...')
    const { getQuoteByQuoteId } = require('./lib/quotes')
    const fetchedQuote = await getQuoteByQuoteId(quote.quote_id)
    
    if (fetchedQuote) {
      console.log('✅ Quote retrieval successful!')
      console.log(`📋 Customer: ${fetchedQuote.customer?.first_name} ${fetchedQuote.customer?.last_name}`)
      console.log(`🏢 Company: ${fetchedQuote.customer?.company}`)
    } else {
      console.log('❌ Quote retrieval failed')
    }

    // Test admin stats
    console.log('\n📊 Testing admin stats...')
    const { getQuoteStats } = require('./lib/admin/quotes')
    const stats = await getQuoteStats()
    
    console.log('✅ Admin stats retrieved:')
    console.log(`   Total quotes: ${stats.total_quotes}`)
    console.log(`   Pending quotes: ${stats.pending_quotes}`)
    console.log(`   Revenue: $${stats.total_revenue}`)

    console.log('\n🎉 All Prisma tests passed!')
    return true

  } catch (error) {
    console.log('❌ Prisma test failed:', error.message)
    if (error.stack) {
      console.log('Stack trace:', error.stack)
    }
    return false
  } finally {
    await prisma.$disconnect()
  }
}

if (require.main === module) {
  testQuoteCreation()
    .then(success => {
      if (success) {
        console.log('\n✅ Prisma conversion is working correctly!')
      } else {
        console.log('\n❌ Prisma conversion needs debugging.')
      }
    })
    .catch(console.error)
}

module.exports = { testQuoteCreation }