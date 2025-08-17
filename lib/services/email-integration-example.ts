/**
 * Email Integration Example
 * 
 * This file demonstrates how to integrate the new email template service
 * with your existing workflow triggers. Copy these examples and adapt
 * them to your specific use cases.
 */

import { emailTemplateService } from './email-template-service';

// ============================================================================
// WORKFLOW INTEGRATION EXAMPLES
// ============================================================================

/**
 * Example: Quote Request Workflow
 * Trigger: Admin selects carriers and clicks "Request Quote"
 */
export async function handleQuoteRequest(data: {
  quoteId: string;
  customerName: string;
  customerEmail: string;
  carriers: Array<{
    id: string;
    name: string;
    email: string;
  }>;
  vehicleDetails: string;
  pickupCity: string;
  pickupState: string;
  deliveryCity: string;
  deliveryState: string;
  baseUrl: string;
}) {
  const results = [];

  try {
    // 1. Send confirmation to customer
    const customerResult = await emailTemplateService.sendQuoteConfirmationToCustomer({
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      quoteId: data.quoteId,
      quoteLink: `${data.baseUrl}/quotes/${data.quoteId}`,
    });
    results.push({ type: 'customer_confirmation', result: customerResult });

    // 2. Send quote requests to all selected carriers
    for (const carrier of data.carriers) {
      const carrierResult = await emailTemplateService.sendQuoteRequestToCarrier({
        carrierEmail: carrier.email,
        carrierName: carrier.name,
        quoteId: data.quoteId,
        vehicleDetails: data.vehicleDetails,
        pickupCity: data.pickupCity,
        pickupState: data.pickupState,
        deliveryCity: data.deliveryCity,
        deliveryState: data.deliveryState,
        carrierQuoteLink: `${data.baseUrl}/carrier-quote/${data.quoteId}/${carrier.id}`,
      });
      results.push({ type: 'carrier_request', carrierId: carrier.id, result: carrierResult });
    }

    console.log('[QUOTE REQUEST WORKFLOW] Emails sent:', results);
    return results;

  } catch (error) {
    console.error('[QUOTE REQUEST WORKFLOW] Error:', error);
    throw error;
  }
}

/**
 * Example: Quote Ready Workflow
 * Trigger: Admin finalizes quote and sends to customer
 */
export async function handleQuoteReady(data: {
  quoteId: string;
  customerName: string;
  customerEmail: string;
  vehicleDetails: string;
  pickupCity: string;
  pickupState: string;
  deliveryCity: string;
  deliveryState: string;
  price: string;
  timeline: string;
  baseUrl: string;
}) {
  try {
    const result = await emailTemplateService.sendQuoteReadyToCustomer({
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      quoteId: data.quoteId,
      vehicleDetails: data.vehicleDetails,
      pickupCity: data.pickupCity,
      pickupState: data.pickupState,
      deliveryCity: data.deliveryCity,
      deliveryState: data.deliveryState,
      price: data.price,
      timeline: data.timeline,
      quoteLink: `${data.baseUrl}/quotes/${data.quoteId}`,
    });

    console.log('[QUOTE READY WORKFLOW] Email sent:', result);
    return result;

  } catch (error) {
    console.error('[QUOTE READY WORKFLOW] Error:', error);
    throw error;
  }
}

/**
 * Example: Order Dispatch Workflow
 * Trigger: Admin dispatches order to selected carrier
 */
export async function handleOrderDispatch(data: {
  orderId: string;
  customerName: string;
  customerEmail: string;
  carrierName: string;
  carrierEmail: string;
  vehicleDetails: string;
  pickupCity: string;
  pickupState: string;
  deliveryCity: string;
  deliveryState: string;
  pickupAddress: string;
  deliveryAddress: string;
  pickupContact: string;
  deliveryContact: string;
  amount: string;
  baseUrl: string;
}) {
  const results = [];

  try {
    // 1. Send order confirmation to customer
    const customerResult = await emailTemplateService.sendOrderConfirmationToCustomer({
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      orderId: data.orderId,
      vehicleDetails: data.vehicleDetails,
      pickupCity: data.pickupCity,
      pickupState: data.pickupState,
      deliveryCity: data.deliveryCity,
      deliveryState: data.deliveryState,
      orderLink: `${data.baseUrl}/orders/${data.orderId}`,
    });
    results.push({ type: 'customer_confirmation', result: customerResult });

    // 2. Send dispatch notification to carrier
    const carrierResult = await emailTemplateService.sendDispatchToCarrier({
      carrierEmail: data.carrierEmail,
      carrierName: data.carrierName,
      orderId: data.orderId,
      vehicleDetails: data.vehicleDetails,
      pickupCity: data.pickupCity,
      pickupState: data.pickupState,
      deliveryCity: data.deliveryCity,
      deliveryState: data.deliveryState,
      pickupAddress: data.pickupAddress,
      deliveryAddress: data.deliveryAddress,
      pickupContact: data.pickupContact,
      deliveryContact: data.deliveryContact,
      carrierOrderLink: `${data.baseUrl}/carrier/orders/${data.orderId}`,
    });
    results.push({ type: 'carrier_dispatch', result: carrierResult });

    // 3. Send invoice to customer
    const invoiceResult = await emailTemplateService.sendInvoiceToCustomer({
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      orderId: data.orderId,
      vehicleDetails: data.vehicleDetails,
      pickupCity: data.pickupCity,
      pickupState: data.pickupState,
      deliveryCity: data.deliveryCity,
      deliveryState: data.deliveryState,
      amount: data.amount,
      invoiceLink: `${data.baseUrl}/invoices/${data.orderId}`,
    });
    results.push({ type: 'customer_invoice', result: invoiceResult });

    console.log('[ORDER DISPATCH WORKFLOW] Emails sent:', results);
    return results;

  } catch (error) {
    console.error('[ORDER DISPATCH WORKFLOW] Error:', error);
    throw error;
  }
}

/**
 * Example: Delivery Workflow
 * Trigger: Carrier marks order as "Delivered"
 */
export async function handleDeliveryCompletion(data: {
  orderId: string;
  customerName: string;
  customerEmail: string;
  baseUrl: string;
  bolAttachment?: {
    filename: string;
    path: string;
  };
}) {
  try {
    const result = await emailTemplateService.sendDeliveryConfirmationToCustomer({
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      orderId: data.orderId,
      orderLink: `${data.baseUrl}/orders/${data.orderId}`,
      bolAttachment: data.bolAttachment,
    });

    console.log('[DELIVERY WORKFLOW] Email sent:', result);
    return result;

  } catch (error) {
    console.error('[DELIVERY WORKFLOW] Error:', error);
    throw error;
  }
}

// ============================================================================
// API ROUTE INTEGRATION EXAMPLES
// ============================================================================

/**
 * Example: API Route for sending quote request emails
 * File: app/api/admin/quotes/[id]/send-quote-request/route.ts
 */
export const sendQuoteRequestAPIExample = `
import { NextRequest, NextResponse } from 'next/server';
import { handleQuoteRequest } from '@/lib/services/email-integration-example';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { carrierIds, customerData, quoteData } = await request.json();
    
    const result = await handleQuoteRequest({
      quoteId: params.id,
      customerName: customerData.name,
      customerEmail: customerData.email,
      carriers: carrierIds.map(id => ({
        id,
        name: carrierData[id].name,
        email: carrierData[id].email,
      })),
      vehicleDetails: quoteData.vehicleDetails,
      pickupCity: quoteData.pickupCity,
      pickupState: quoteData.pickupState,
      deliveryCity: quoteData.deliveryCity,
      deliveryState: quoteData.deliveryState,
      baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
    });

    return NextResponse.json({ success: true, results: result });
  } catch (error) {
    console.error('Error sending quote request emails:', error);
    return NextResponse.json(
      { error: 'Failed to send emails' },
      { status: 500 }
    );
  }
}
`;

/**
 * Example: API Route for order dispatch emails
 * File: app/api/admin/orders/[id]/dispatch/route.ts
 */
export const dispatchOrderAPIExample = `
import { NextRequest, NextResponse } from 'next/server';
import { handleOrderDispatch } from '@/lib/services/email-integration-example';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderData = await request.json();
    
    const result = await handleOrderDispatch({
      orderId: params.id,
      ...orderData,
      baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
    });

    return NextResponse.json({ success: true, results: result });
  } catch (error) {
    console.error('Error sending dispatch emails:', error);
    return NextResponse.json(
      { error: 'Failed to send emails' },
      { status: 500 }
    );
  }
}
`;

// ============================================================================
// TESTING UTILITIES
// ============================================================================

/**
 * Test function to validate email template rendering
 */
export async function testEmailTemplates() {
  console.log('Testing email templates...');

  // Test data
  const testData = {
    customerName: 'John Doe',
    customerEmail: 'test@example.com',
    carrierName: 'Test Carrier',
    carrierEmail: 'carrier@example.com',
    quoteId: 'QUOTE-12345',
    orderId: 'ORDER-67890',
    vehicleDetails: '2023 Honda Civic',
    pickupCity: 'Los Angeles',
    pickupState: 'CA',
    deliveryCity: 'Phoenix',
    deliveryState: 'AZ',
    price: '1200',
    timeline: '2-3 days',
    baseUrl: 'http://localhost:3000',
  };

  // Test each template
  const tests = [
    {
      name: 'Quote Request to Carrier',
      test: () => emailTemplateService.sendQuoteRequestToCarrier({
        carrierEmail: testData.carrierEmail,
        carrierName: testData.carrierName,
        quoteId: testData.quoteId,
        vehicleDetails: testData.vehicleDetails,
        pickupCity: testData.pickupCity,
        pickupState: testData.pickupState,
        deliveryCity: testData.deliveryCity,
        deliveryState: testData.deliveryState,
        carrierQuoteLink: \`\${testData.baseUrl}/carrier-quote/\${testData.quoteId}/123\`,
      }),
    },
    {
      name: 'Quote Confirmation to Customer',
      test: () => emailTemplateService.sendQuoteConfirmationToCustomer({
        customerEmail: testData.customerEmail,
        customerName: testData.customerName,
        quoteId: testData.quoteId,
        quoteLink: \`\${testData.baseUrl}/quotes/\${testData.quoteId}\`,
      }),
    },
    // Add more tests as needed...
  ];

  for (const test of tests) {
    try {
      console.log(\`Testing: \${test.name}\`);
      const result = await test.test();
      console.log(\`✅ \${test.name}: \`, result.success ? 'SUCCESS' : 'FAILED');
      if (!result.success) {
        console.error(\`   Error: \${result.error}\`);
      }
    } catch (error) {
      console.error(\`❌ \${test.name}: ERROR\`, error);
    }
  }
}

// ============================================================================
// EXPORT FOR USE IN YOUR APPLICATION
// ============================================================================

export {
  // Workflow handlers
  handleQuoteRequest,
  handleQuoteReady,
  handleOrderDispatch,
  handleDeliveryCompletion,
  
  // Testing
  testEmailTemplates,
};