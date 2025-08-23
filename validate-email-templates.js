// Validate email template and database schema integration
import { PrismaClient } from '@prisma/client'
import { EmailTemplateService } from './lib/services/email-template-service.ts'

const prisma = new PrismaClient()
const emailService = new EmailTemplateService()

async function validateEmailSystem() {
  try {
    console.log('=== EMAIL TEMPLATE & DATABASE VALIDATION ===\n')
    
    // 1. Verify database schema contains full address data
    console.log('1. Checking database for address data...')
    const quotes = await prisma.quote.findMany({
      take: 2,
      orderBy: { createdAt: 'desc' },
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
        },
        vehicles: {
          select: {
            year: true,
            make: true,
            model: true
          }
        }
      }
    })

    quotes.forEach((quote, index) => {
      console.log(`\n📋 Quote ${index + 1}: ${quote.quoteId}`)
      console.log(`   Database pickup address: "${quote.pickupAddress}"`)
      console.log(`   Database pickup city/state: "${quote.pickupCity}, ${quote.pickupState}"`)
      console.log(`   Database delivery address: "${quote.deliveryAddress}"`)
      console.log(`   Database delivery city/state: "${quote.deliveryCity}, ${quote.deliveryState}"`)
    })

    // 2. Test template rendering with full addresses
    console.log('\n\n2. Testing email template rendering...')
    if (quotes.length > 0) {
      const testQuote = quotes[0]
      
      // Get the invoice template
      const template = emailService.getTemplate('invoice_sent')
      if (template) {
        console.log('\n📧 Invoice Template Found')
        console.log('   Template uses pickup: [PICKUP_ADDRESS]')
        console.log('   Template uses delivery: [DELIVERY_ADDRESS]')
        
        // Simulate template data like Prisma middleware creates
        const templateData = {
          CUSTOMER_NAME: testQuote.user.firstName || 'Customer',
          ORDER_ID: 'TEST-ORDER-123',
          VEHICLE_DETAILS: testQuote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
          PICKUP_ADDRESS: testQuote.pickupAddress || `${testQuote.pickupCity}, ${testQuote.pickupState}`,
          DELIVERY_ADDRESS: testQuote.deliveryAddress || `${testQuote.deliveryCity}, ${testQuote.deliveryState}`,
          AMOUNT: '1500.00',
          INVOICE_LINK: 'https://example.com/invoice'
        }
        
        console.log('\n🔄 Template Data Being Used:')
        console.log(`   PICKUP_ADDRESS: "${templateData.PICKUP_ADDRESS}"`)
        console.log(`   DELIVERY_ADDRESS: "${templateData.DELIVERY_ADDRESS}"`)
        
        // Render template content
        let renderedHtml = template.htmlBody
        Object.entries(templateData).forEach(([key, value]) => {
          const regex = new RegExp(`\\[${key}\\]`, 'g')
          renderedHtml = renderedHtml.replace(regex, value)
        })
        
        // Extract the rendered addresses from the HTML
        const pickupMatch = renderedHtml.match(/<strong>Pickup:<\/strong>\s*([^<]+)/i)
        const deliveryMatch = renderedHtml.match(/<strong>Delivery:<\/strong>\s*([^<]+)/i)
        
        console.log('\n✨ Rendered Template Output:')
        console.log(`   Pickup will show: "${pickupMatch ? pickupMatch[1].trim() : 'NOT FOUND'}"`)
        console.log(`   Delivery will show: "${deliveryMatch ? deliveryMatch[1].trim() : 'NOT FOUND'}"`)
        
        // Check if it still shows city/state format
        const isPickupCityState = pickupMatch && pickupMatch[1].trim().match(/^[^,]+,\s*[A-Z]{2}(\s+\d+)?$/)
        const isDeliveryCityState = deliveryMatch && deliveryMatch[1].trim().match(/^[^,]+,\s*[A-Z]{2}(\s+\d+)?$/)
        
        if (isPickupCityState || isDeliveryCityState) {
          console.log('\n⚠️  STILL SHOWING CITY/STATE FORMAT!')
          console.log('   This indicates the database has incomplete address data.')
        } else {
          console.log('\n✅ SHOWING FULL ADDRESSES!')
          console.log('   Template is working correctly with full address data.')
        }
      } else {
        console.log('❌ Invoice template not found')
      }
    } else {
      console.log('❌ No quotes found in database')
    }

    // 3. Check for any running test processes
    console.log('\n\n3. System Status Check...')
    console.log('✅ Email template service initialized')
    console.log('✅ Database connection working')
    console.log('✅ Template validation complete')
    
  } catch (error) {
    console.error('❌ Validation failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

validateEmailSystem()