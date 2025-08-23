// Check actual database data for quotes
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkQuoteData() {
  try {
    console.log('=== CHECKING DATABASE QUOTE DATA ===\n')
    
    // Get a few recent quotes with address data
    const quotes = await prisma.quote.findMany({
      take: 3,
      orderBy: { createdAt: 'desc' },
      select: {
        quoteId: true,
        pickupAddress: true,
        pickupCity: true,
        pickupState: true,
        deliveryAddress: true,
        deliveryCity: true,
        deliveryState: true,
        status: true,
        user: {
          select: {
            firstName: true,
            email: true
          }
        }
      }
    })

    if (quotes.length === 0) {
      console.log('❌ No quotes found in database')
      return
    }

    quotes.forEach((quote, index) => {
      console.log(`📋 Quote ${index + 1}: ${quote.quoteId}`)
      console.log(`   Status: ${quote.status}`)
      console.log(`   Customer: ${quote.user?.firstName || 'Unknown'} (${quote.user?.email || 'No email'})`)
      console.log(`   Pickup Address: "${quote.pickupAddress || 'NULL'}"`)
      console.log(`   Pickup City/State: ${quote.pickupCity || 'NULL'}, ${quote.pickupState || 'NULL'}`)
      console.log(`   Delivery Address: "${quote.deliveryAddress || 'NULL'}"`)
      console.log(`   Delivery City/State: ${quote.deliveryCity || 'NULL'}, ${quote.deliveryState || 'NULL'}`)
      console.log('')
    })

    // Check for quotes with SENT status specifically
    const sentQuotes = await prisma.quote.findMany({
      where: { status: 'SENT' },
      select: {
        quoteId: true,
        pickupAddress: true,
        pickupCity: true,
        pickupState: true,
        deliveryAddress: true,
        deliveryCity: true,
        deliveryState: true,
        user: {
          select: {
            firstName: true,
            email: true
          }
        }
      }
    })

    console.log(`\n🔍 Found ${sentQuotes.length} quotes with SENT status`)
    if (sentQuotes.length > 0) {
      console.log('These would trigger the Prisma middleware for email sending:')
      sentQuotes.forEach(quote => {
        console.log(`   ${quote.quoteId}: pickup="${quote.pickupAddress || 'NULL'}", delivery="${quote.deliveryAddress || 'NULL'}"`)
      })
    }

  } catch (error) {
    console.error('Error checking database:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkQuoteData()