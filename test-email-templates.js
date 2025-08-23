/**
 * Email Template Testing Script
 * 
 * Run this script to test the email template system:
 * node test-email-templates.js
 */

const { emailTemplateService } = require('./lib/services/email-template-service');

async function testEmailSystem() {
  console.log('🚀 Testing Central Fleet Email Template System\n');

  // Test data
  const testData = {
    customerName: 'John Doe',
    customerEmail: 'customer@example.com',
    carrierName: 'ABC Transport',
    carrierEmail: 'carrier@example.com',
    quoteId: 'QUOTE-12345',
    orderId: 'ORDER-67890',
    vehicleDetails: '2023 Honda Civic, VIN: 1HGBH41JXMN109186',
    pickupCity: 'Los Angeles',
    pickupState: 'CA',
    deliveryCity: 'Phoenix',
    deliveryState: 'AZ',
    pickupAddress: '123 Main St, Los Angeles, CA 90210',
    deliveryAddress: '456 Oak Ave, Phoenix, AZ 85001',
    pickupContact: 'Jane Smith (555) 123-4567',
    deliveryContact: 'Bob Johnson (555) 987-6543',
    price: '1200.00',
    amount: '1200.00',
    timeline: '2-3 days',
    pickupDate: '2024-01-15',
    etaDate: '2024-01-17',
    baseUrl: 'http://localhost:3000',
  };

  console.log('📋 Available Templates:');
  const templates = emailTemplateService.getAllTemplates();
  templates.forEach((template, index) => {
    console.log(`  ${index + 1}. ${template.name} (${template.category})`);
  });
  console.log();

  // Test each template
  const tests = [
    {
      name: '📨 Quote Request to Carrier',
      templateId: 'quote_request_carrier',
      test: () => emailTemplateService.sendQuoteRequestToCarrier({
        carrierEmail: testData.carrierEmail,
        carrierName: testData.carrierName,
        quoteId: testData.quoteId,
        vehicleDetails: testData.vehicleDetails,
        pickupLocation: testData.pickupAddress,
        deliveryLocation: testData.deliveryAddress,
        carrierQuoteLink: `${testData.baseUrl}/carrier-quote/${testData.quoteId}/123`,
      }),
    },
    {
      name: '✅ Quote Confirmation to Customer',
      templateId: 'quote_request_confirmation',
      test: () => emailTemplateService.sendQuoteConfirmationToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        quoteId: testData.quoteId,
        quoteLink: `${testData.baseUrl}/quotes/${testData.quoteId}`,
      }),
    },
    {
      name: '💰 Quote Ready for Customer',
      templateId: 'quote_ready_customer',
      test: () => emailTemplateService.sendQuoteReadyToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        quoteId: testData.quoteId,
        vehicleDetails: testData.vehicleDetails,
        pickupCity: testData.pickupCity,
        pickupState: testData.pickupState,
        deliveryCity: testData.deliveryCity,
        deliveryState: testData.deliveryState,
        pickupAddress: testData.pickupAddress,
        deliveryAddress: testData.deliveryAddress,
        price: testData.price,
        timeline: testData.timeline,
        quoteLink: `${testData.baseUrl}/quotes/${testData.quoteId}`,
      }),
    },
    {
      name: '📋 Order Confirmation',
      templateId: 'order_confirmation',
      test: () => emailTemplateService.sendOrderConfirmationToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        orderId: testData.orderId,
        quoteId: testData.quoteId,
        pickupLocation: testData.pickupAddress,
        deliveryLocation: testData.deliveryAddress,
        vehicleDetails: testData.vehicleDetails,
        estimatedPickupDate: testData.pickupDate,
        estimatedDeliveryDate: testData.etaDate,
        trackingLink: `${testData.baseUrl}/orders/${testData.orderId}`,
      }),
    },
    {
      name: '🚛 Pickup Notification',
      templateId: 'pickup_notification',
      test: () => emailTemplateService.sendPickupNotificationToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        orderId: testData.orderId,
        vehicleDetails: testData.vehicleDetails,
        pickupDate: testData.pickupDate,
        etaDate: testData.etaDate,
        orderLink: `${testData.baseUrl}/orders/${testData.orderId}`,
      }),
    },
    {
      name: '🏁 Delivery Confirmation',
      templateId: 'delivery_confirmation',
      test: () => emailTemplateService.sendDeliveryConfirmationToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        orderId: testData.orderId,
        orderLink: `${testData.baseUrl}/orders/${testData.orderId}`,
      }),
    },
    {
      name: '💳 Invoice Sent',
      templateId: 'invoice_sent',
      test: () => emailTemplateService.sendInvoiceToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        orderId: testData.orderId,
        vehicleDetails: testData.vehicleDetails,
        pickupAddress: `${testData.pickupAddress}, ${testData.pickupCity}, ${testData.pickupState}`,
        deliveryAddress: `${testData.deliveryAddress}, ${testData.deliveryCity}, ${testData.deliveryState}`,
        amount: testData.amount,
        invoiceLink: `${testData.baseUrl}/invoices/${testData.orderId}`,
      }),
    },
    {
      name: '💸 Payment Confirmation',
      templateId: 'payment_received',
      test: () => emailTemplateService.sendPaymentConfirmationToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        orderId: testData.orderId,
        orderLink: `${testData.baseUrl}/orders/${testData.orderId}`,
      }),
    },
    {
      name: '🚚 Dispatch to Carrier',
      templateId: 'dispatch_carrier',
      test: () => emailTemplateService.sendDispatchToCarrier({
        carrierEmail: testData.carrierEmail,
        carrierName: testData.carrierName,
        orderId: testData.orderId,
        vehicleDetails: testData.vehicleDetails,
        pickupCity: testData.pickupCity,
        pickupState: testData.pickupState,
        deliveryCity: testData.deliveryCity,
        deliveryState: testData.deliveryState,
        pickupAddress: testData.pickupAddress,
        deliveryAddress: testData.deliveryAddress,
        pickupContact: testData.pickupContact,
        deliveryContact: testData.deliveryContact,
        carrierOrderLink: `${testData.baseUrl}/carrier/orders/${testData.orderId}`,
      }),
    },
    {
      name: '📞 Follow-up to Carrier',
      templateId: 'followup_carrier',
      test: () => emailTemplateService.sendFollowUpToCarrier({
        carrierEmail: testData.carrierEmail,
        carrierName: testData.carrierName,
        orderId: testData.orderId,
        vehicleDetails: testData.vehicleDetails,
        pickupCity: testData.pickupCity,
        pickupState: testData.pickupState,
        deliveryCity: testData.deliveryCity,
        deliveryState: testData.deliveryState,
        carrierOrderLink: `${testData.baseUrl}/carrier/orders/${testData.orderId}`,
      }),
    },
  ];

  console.log('🧪 Running Email Tests...\n');

  let successCount = 0;
  let failCount = 0;

  for (const test of tests) {
    try {
      console.log(`Testing: ${test.name}`);
      const result = await test.test();
      
      if (result.success) {
        console.log(`   ✅ SUCCESS - Message ID: ${result.messageId}`);
        successCount++;
      } else {
        console.log(`   ❌ FAILED - Error: ${result.error}`);
        failCount++;
      }
    } catch (error) {
      console.log(`   💥 ERROR - ${error.message}`);
      failCount++;
    }
    console.log();
  }

  console.log('📊 Test Results:');
  console.log(`   ✅ Successful: ${successCount}`);
  console.log(`   ❌ Failed: ${failCount}`);
  console.log(`   📧 Total Templates: ${tests.length}`);

  if (failCount === 0) {
    console.log('\n🎉 All email templates are working correctly!');
  } else {
    console.log('\n⚠️  Some email templates had issues. Check your configuration.');
  }

  // Test template preview (without actually sending)
  console.log('\n🔍 Template Preview Example:');
  const previewTemplate = emailTemplateService.getTemplate('quote_ready_customer');
  if (previewTemplate) {
    console.log(`Template: ${previewTemplate.name}`);
    console.log(`Subject: ${previewTemplate.subject}`);
    console.log(`Category: ${previewTemplate.category}`);
    console.log(`Trigger: ${previewTemplate.trigger}`);
  }
}

// Run the test if this file is executed directly
if (require.main === module) {
  testEmailSystem()
    .then(() => {
      console.log('\n✨ Email template testing completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Email template testing failed:', error);
      process.exit(1);
    });
}

module.exports = { testEmailSystem };