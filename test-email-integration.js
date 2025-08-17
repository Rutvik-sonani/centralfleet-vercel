#!/usr/bin/env node

/**
 * Email Integration Test Script
 * Tests the complete email integration with Prisma middleware
 */

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

// Load environment variables manually
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envFile = fs.readFileSync(envPath, 'utf8');
  const envVars = envFile.split('\n').filter(line => line.includes('='));
  
  envVars.forEach(line => {
    const [key, ...values] = line.split('=');
    if (key && values.length > 0) {
      process.env[key.trim()] = values.join('=').trim().replace(/^["']|["']$/g, '');
    }
  });
}

console.log('🧪 Email Integration Test Suite');
console.log('================================');

async function testEmailIntegration() {
  const prisma = new PrismaClient();
  
  try {
    console.log('\n📧 Email Environment Check:');
    console.log('EMAIL_HOST:', process.env.EMAIL_HOST || 'Not set');
    console.log('EMAIL_USER:', process.env.EMAIL_USER || 'Not set');
    console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '***set***' : 'Not set');
    console.log('NEXT_PUBLIC_BASE_URL:', process.env.NEXT_PUBLIC_BASE_URL || 'Not set');

    // Test 1: Create a test quote (should trigger customer confirmation email)
    console.log('\n📝 Test 1: Creating test quote...');
    
    // First, find or create a test user
    let testUser = await prisma.user.findFirst({
      where: { email: 'test@centralfleet.com' }
    });
    
    if (!testUser) {
      console.log('Creating test user...');
      testUser = await prisma.user.create({
        data: {
          email: 'test@centralfleet.com',
          firstName: 'Test',
          lastName: 'User',
          passwordHash: 'hashedpassword123',
          phone: '555-0123',
          company: 'Test Company',
        }
      });
    }
    
    console.log('✅ Test user ready:', testUser.email);
    
    // Create test quote
    const testQuote = await prisma.quote.create({
      data: {
        userId: testUser.id,
        quoteId: `TEST-${Date.now()}`,
        pickupAddress: '123 Test St',
        pickupCity: 'Test City',
        pickupState: 'CA',
        pickupZip: '90210',
        deliveryAddress: '456 Demo Ave',
        deliveryCity: 'Demo City',
        deliveryState: 'NY',
        deliveryZip: '10001',
        status: 'REQUESTED',
        vehicles: {
          create: [
            {
              year: 2020,
              make: 'Tesla',
              model: 'Model 3',
            }
          ]
        }
      },
      include: {
        vehicles: true,
        user: true,
      }
    });
    
    console.log('✅ Test quote created:', testQuote.quoteId);
    console.log('🔄 Email middleware should send customer confirmation email...');
    
    // Wait a moment for async email
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 2: Create a test carrier quote request (should trigger carrier email)
    console.log('\n📞 Test 2: Creating test carrier quote request...');
    
    // Find or create a test carrier
    let testCarrier = await prisma.carrier.findFirst({
      where: { contactEmail: 'carrier@test.com' }
    });
    
    if (!testCarrier) {
      console.log('Creating test carrier...');
      testCarrier = await prisma.carrier.create({
        data: {
          id: `CAR-${Date.now()}`,
          name: 'Test Carrier LLC',
          contactEmail: 'carrier@test.com',
          contactName: 'John Carrier',
          contactPhone: '555-0456',
          mcNumber: 'MC123456',
          dotNumber: 'DOT789012',
          streetAddress: '123 Carrier St',
          city: 'Carrier City',
          province: 'ON',
          postalCode: 'K1A 0A6',
          equipmentTypes: ['flatbed', 'enclosed'],
          coverageAreas: ['Ontario', 'Quebec'],
          insuranceExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
          paymentTerms: 'NET-30',
          joinedDate: new Date(),
        }
      });
    }
    
    console.log('✅ Test carrier ready:', testCarrier.contactEmail);
    
    // Create carrier quote request
    const carrierRequest = await prisma.carrierQuoteRequest.create({
      data: {
        quoteId: testQuote.id,
        carrierId: testCarrier.id,
        requestId: `CQR-${Date.now()}`,
        status: 'SENT',
        sentByAdminId: testUser.id,
      },
      include: {
        quote: {
          include: {
            vehicles: true,
          }
        },
        carrier: true,
      }
    });
    
    console.log('✅ Carrier quote request created');
    console.log('🔄 Email middleware should send carrier quote request email...');
    
    // Wait for async email
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 3: Create and update an order status (should trigger status emails)
    console.log('\n📦 Test 3: Creating and updating order status...');
    
    const testOrder = await prisma.order.create({
      data: {
        orderId: `ORD-${Date.now()}`,
        userId: testUser.id,
        quoteId: testQuote.id,
        status: 'PENDING',
        customerPrice: 1500.00,
        carrierCost: 1200.00,
        margin: 300.00,
        marginPercentage: 20.0,
        estimatedPickupDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        estimatedDeliveryDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
      }
    });
    
    console.log('✅ Test order created:', testOrder.orderId);
    
    // Update order to confirmed status
    console.log('Updating order status to confirmed...');
    await prisma.order.update({
      where: { id: testOrder.id },
      data: { status: 'CONFIRMED' }
    });
    
    console.log('🔄 Email middleware should send order confirmation email...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Update order to in_transit status
    console.log('Updating order status to in_transit...');
    await prisma.order.update({
      where: { id: testOrder.id },
      data: { 
        status: 'IN_TRANSIT',
        actualPickupDate: new Date(),
        carrierName: 'Test Transport Co',
        trackingNumber: 'TRACK123456'
      }
    });
    
    console.log('🔄 Email middleware should send pickup notification email...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Update order to delivered status
    console.log('Updating order status to delivered...');
    await prisma.order.update({
      where: { id: testOrder.id },
      data: { 
        status: 'DELIVERED',
        actualDeliveryDate: new Date()
      }
    });
    
    console.log('🔄 Email middleware should send delivery confirmation email...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 4: Create and pay an invoice (should trigger payment confirmation)
    console.log('\n💳 Test 4: Creating and paying invoice...');
    
    const testInvoice = await prisma.invoice.create({
      data: {
        invoiceId: `INV-${Date.now()}`,
        userId: testUser.id,
        orderId: testOrder.id,
        subtotal: 1500.00,
        taxRate: 0.00,
        taxAmount: 0.00,
        totalAmount: 1500.00,
        status: 'UNPAID',
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      }
    });
    
    console.log('✅ Test invoice created:', testInvoice.invoiceId);
    
    // Mark invoice as paid
    console.log('Marking invoice as paid...');
    await prisma.invoice.update({
      where: { invoiceId: testInvoice.invoiceId },
      data: { 
        status: 'PAID',
        paidDate: new Date(),
        paymentMethod: 'stripe',
        paymentReference: 'pi_test123456'
      }
    });
    
    console.log('🔄 Email middleware should send payment confirmation email...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('\n✅ All integration tests completed!');
    console.log('\n📋 Summary:');
    console.log('• Quote creation → Customer confirmation email');
    console.log('• Carrier assignment → Carrier quote request email');
    console.log('• Order confirmed → Order confirmation email');
    console.log('• Order in transit → Pickup notification email');
    console.log('• Order delivered → Delivery confirmation email');
    console.log('• Invoice paid → Payment confirmation email');
    
    console.log('\n📝 Check the console output above for email middleware logs.');
    console.log('If emails are enabled, check the recipient inboxes.');
    console.log('If emails are disabled, the middleware will log the email details.');

  } catch (error) {
    console.error('\n❌ Integration test failed:', error);
    if (error.message) {
      console.error('Error message:', error.message);
    }
    if (error.stack) {
      console.error('Error stack:', error.stack);
    }
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testEmailIntegration().catch(console.error);