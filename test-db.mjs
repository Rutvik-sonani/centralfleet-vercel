// Test database connection
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testDatabaseConnection() {
  try {
    console.log('Testing database connection...')
    
    // Test basic connection
    await prisma.$connect()
    console.log('✅ Database connected successfully')
    
    // Test Carrier model access
    const carrierCount = await prisma.carrier.count()
    console.log(`📊 Current carrier count: ${carrierCount}`)
    
    // Test simple carrier creation
    console.log('Testing carrier creation...')
    const testCarrier = await prisma.carrier.create({
      data: {
        id: `CAR-TEST-${Date.now()}`,
        name: "DB Test Transport",
        dot_number: "DOT000001", 
        mc_number: "MC-000001",
        contact_name: "Test User",
        contact_email: "test@dbtest.com",
        contact_phone: "5551234567",
        street_address: "123 DB Test St",
        city: "Test City",
        province: "Ontario", 
        postal_code: "M1M1M1",
        country: "Canada",
        insurance_expiry: new Date('2025-12-31'),
        payment_terms: "Net 30",
        equipment_types: ["Open Trailer"],
        coverage_areas: ["Ontario"],
        specialties: ["Test"],
        joined_date: new Date(),
        status: "PENDING"
      }
    })
    
    console.log('✅ Test carrier created:', testCarrier.id)
    
    // Clean up test data
    await prisma.carrier.delete({
      where: { id: testCarrier.id }
    })
    console.log('🧹 Test carrier cleaned up')
    
  } catch (error) {
    console.error('❌ Database test failed:', error)
  } finally {
    await prisma.$disconnect()
    console.log('Database connection closed')
  }
}

testDatabaseConnection()