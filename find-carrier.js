const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function findCarrier() {
  try {
    console.log('🔍 Finding carrier information for order 7')
    
    // Get order 7's quote and carrier quotes
    const order = await prisma.order.findUnique({
      where: { id: 7 },
      include: {
        quote: {
          include: {
            carrierQuotes: {
              include: {
                carrier: true
              }
            }
          }
        }
      }
    })

    console.log('Available carrier quotes:')
    for (const cq of order.quote.carrierQuotes) {
      console.log(`Carrier Quote ID: ${cq.id}`)
      console.log(`Carrier ID: ${cq.carrierId}`)
      console.log(`Carrier Name: ${cq.carrier.name}`)
      console.log(`DOT Number: ${cq.carrier.dotNumber}`)
      console.log(`Status: ${cq.status}`)
      console.log('---')
    }

    // Let's also check the actual carrier table
    const carriers = await prisma.carrier.findMany({
      where: {
        name: {
          contains: 'Auto Transport',
          mode: 'insensitive'
        }
      }
    })

    console.log('\nCarriers matching "Auto Transport":')
    for (const carrier of carriers) {
      console.log(`ID: ${carrier.id}`)
      console.log(`Name: ${carrier.name}`)
      console.log(`DOT: ${carrier.dotNumber}`)
      console.log('---')
    }

  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

findCarrier()