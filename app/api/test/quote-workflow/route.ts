import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requestQuoteFromCarriers } from '@/lib/admin/quote-carriers'

export async function POST(request: NextRequest) {
  try {
    const { action, quoteId, carrierId, carrierAmount, transitTime, notes } = await request.json()
    
    if (action === 'send_request') {
      // Send quote request to carrier (creates CarrierQuoteRequest with proper sentAt)
      const result = await requestQuoteFromCarriers({
        quoteId: parseInt(quoteId),
        carrierIds: [carrierId],
        message: 'Test quote request for timing validation',
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      })
      
      return NextResponse.json({
        success: true,
        message: 'Quote request sent to carrier',
        result
      })
    }
    
    if (action === 'simulate_carrier_response') {
      // Wait a few seconds to simulate response time, then create carrier response
      setTimeout(async () => {
        try {
          // Find the quote
          const quote = await prisma.quote.findFirst({
            where: { id: parseInt(quoteId) }
          })
          
          if (!quote) return
          
          // Find the carrier
          const carrier = await prisma.carrier.findFirst({
            where: { id: carrierId }
          })
          
          if (!carrier) return
          
          // Find the CarrierQuoteRequest
          const carrierRequest = await prisma.carrierQuoteRequest.findFirst({
            where: {
              quoteId: quote.id,
              carrierId: carrier.id
            }
          })
          
          if (!carrierRequest) return
          
          // Create CarrierQuote response
          await prisma.carrierQuote.create({
            data: {
              carrierRequestId: carrierRequest.id,
              quoteId: quote.id,
              carrierId: carrier.id,
              carrierAmount: Number(carrierAmount) || 450.00,
              customerAmount: (Number(carrierAmount) || 450.00) * 1.15,
              margin: (Number(carrierAmount) || 450.00) * 0.15,
              marginPercentage: 15.00,
              transitDays: transitTime || "3",
              responseMessage: notes || 'Test carrier response',
              status: 'RECEIVED',
              receivedAt: new Date(),
              carrierQuoteId: `CQ-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${quote.id.toString().padStart(4, '0')}-${carrier.id.slice(-6)}`
            }
          })
          
          // Update CarrierQuoteRequest status
          await prisma.carrierQuoteRequest.update({
            where: { id: carrierRequest.id },
            data: {
              status: 'RESPONDED',
              responseReceivedAt: new Date()
            }
          })
          
          console.log('Simulated carrier response created for quote', quoteId, 'and carrier', carrierId)
        } catch (error) {
          console.error('Error creating simulated carrier response:', error)
        }
      }, 3000) // 3 second delay to simulate response time
      
      return NextResponse.json({
        success: true,
        message: 'Simulated carrier response will be created in 3 seconds'
      })
    }
    
    if (action === 'create_test_data') {
      // Create some test data with different response times
      const quotes = await prisma.quote.findMany({
        take: 3,
        include: { vehicles: true }
      })
      
      const carriers = await prisma.carrier.findMany({
        where: { status: 'ACTIVE' },
        take: 2
      })
      
      if (quotes.length === 0 || carriers.length === 0) {
        return NextResponse.json({
          success: false,
          message: 'Need at least 1 quote and 1 carrier to create test data'
        })
      }
      
      const testDataResults = []
      
      for (let i = 0; i < Math.min(quotes.length, 3); i++) {
        const quote = quotes[i]
        const carrier = carriers[i % carriers.length]
        
        // Check if CarrierQuoteRequest already exists
        let carrierRequest = await prisma.carrierQuoteRequest.findFirst({
          where: {
            quoteId: quote.id,
            carrierId: carrier.id
          }
        })
        
        // Create CarrierQuoteRequest with past sentAt timestamp
        const sentAt = new Date(Date.now() - (i + 1) * 2 * 60 * 60 * 1000) // 2, 4, 6 hours ago
        
        if (!carrierRequest) {
          carrierRequest = await prisma.carrierQuoteRequest.create({
            data: {
              quoteId: quote.id,
              carrierId: carrier.id,
              requestId: `CQR-TEST-${Date.now()}-${i}`,
              status: 'RESPONDED',
              priority: 'NORMAL',
              sentByAdminId: 1,
              sentAt: sentAt,
              responseReceivedAt: new Date(),
              requestMessage: `Test quote request ${i + 1}`
            }
          })
        } else {
          // Update existing request with test timing
          carrierRequest = await prisma.carrierQuoteRequest.update({
            where: { id: carrierRequest.id },
            data: {
              sentAt: sentAt,
              status: 'RESPONDED',
              responseReceivedAt: new Date()
            }
          })
        }
        
        // Check if CarrierQuote already exists
        const existingCarrierQuote = await prisma.carrierQuote.findFirst({
          where: {
            quoteId: quote.id,
            carrierId: carrier.id
          }
        })
        
        // Create or update CarrierQuote response
        const carrierAmount = 400 + (i * 50) // 400, 450, 500
        let carrierQuote
        
        if (!existingCarrierQuote) {
          carrierQuote = await prisma.carrierQuote.create({
            data: {
              carrierRequestId: carrierRequest.id,
              quoteId: quote.id,
              carrierId: carrier.id,
              carrierAmount: carrierAmount,
              customerAmount: carrierAmount * 1.15,
              margin: carrierAmount * 0.15,
              marginPercentage: 15.00,
              transitDays: (3 + i).toString(),
              responseMessage: `Test response ${i + 1}`,
              status: 'RECEIVED',
              receivedAt: new Date(),
              carrierQuoteId: `CQ-TEST-${Date.now()}-${quote.id}-${carrier.id.slice(-6)}`
            }
          })
        } else {
          carrierQuote = await prisma.carrierQuote.update({
            where: { id: existingCarrierQuote.id },
            data: {
              carrierAmount: carrierAmount,
              customerAmount: carrierAmount * 1.15,
              margin: carrierAmount * 0.15,
              marginPercentage: 15.00,
              transitDays: (3 + i).toString(),
              responseMessage: `Test response ${i + 1} - Updated`,
              receivedAt: new Date()
            }
          })
        }
        
        testDataResults.push({
          quote: quote.quoteId,
          carrier: carrier.name,
          sentAt: sentAt.toISOString(),
          receivedAt: new Date().toISOString(),
          responseTimeHours: (Date.now() - sentAt.getTime()) / (1000 * 60 * 60),
          carrierAmount: carrierAmount
        })
      }
      
      return NextResponse.json({
        success: true,
        message: 'Test data created successfully',
        testData: testDataResults
      })
    }
    
    return NextResponse.json({
      success: false,
      message: 'Invalid action. Use send_request, simulate_carrier_response, or create_test_data'
    }, { status: 400 })
    
  } catch (error) {
    console.error('Test workflow error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Quote workflow test endpoint',
    usage: {
      'POST with action=send_request': 'Send quote request to carrier',
      'POST with action=simulate_carrier_response': 'Simulate carrier response after delay',
      'POST with action=create_test_data': 'Create test data with different response times'
    }
  })
}