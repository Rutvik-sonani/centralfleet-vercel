# Central Fleet Email Template System

## Overview

The Central Fleet Email Template System provides a centralized, type-safe solution for managing all email communications in your fleet management application. This system implements all 11 email templates from your workflow requirements and integrates seamlessly with your existing Next.js/TypeScript codebase.

## Features

✅ **11 Complete Email Templates** - All templates from your specification  
✅ **Gmail SMTP Integration** - Uses your existing email credentials  
✅ **TypeScript Support** - Full type safety and IntelliSense  
✅ **Variable Replacement** - Dynamic content with `[VARIABLE_NAME]` syntax  
✅ **HTML & Text Versions** - Both formats for better compatibility  
✅ **Attachment Support** - PDFs, BOLs, and other documents  
✅ **Error Handling** - Comprehensive error tracking and logging  
✅ **Testing Utilities** - Built-in validation and testing tools  

## Quick Start

### 1. Import the Service

```typescript
import { emailTemplateService } from '@/lib/services/email-template-service';
```

### 2. Send an Email

```typescript
// Example: Send quote request to carrier
const result = await emailTemplateService.sendQuoteRequestToCarrier({
  carrierEmail: 'carrier@example.com',
  carrierName: 'ABC Transport',
  quoteId: 'QUOTE-12345',
  vehicleDetails: '2023 Honda Civic',
  pickupCity: 'Los Angeles',
  pickupState: 'CA',
  deliveryCity: 'Phoenix',
  deliveryState: 'AZ',
  carrierQuoteLink: 'https://yoursite.com/carrier-quote/12345/456',
});

if (result.success) {
  console.log('Email sent successfully:', result.messageId);
} else {
  console.error('Email failed:', result.error);
}
```

## Available Email Templates

### Customer Communications

1. **Quote Request Confirmation** (`quote_request_confirmation`)
   - Trigger: Customer submits quote request
   - Method: `sendQuoteConfirmationToCustomer()`

2. **Quote Ready** (`quote_ready_customer`)
   - Trigger: Admin finalizes quote for customer approval
   - Method: `sendQuoteReadyToCustomer()`

3. **Quote Accepted** (`quote_accepted_confirmation`)
   - Trigger: Customer accepts quote
   - Method: `sendEmail()` with templateId

4. **Order Confirmation** (`order_confirmation`)
   - Trigger: Admin confirms order
   - Method: `sendOrderConfirmationToCustomer()`

5. **Pickup Notification** (`pickup_notification`)
   - Trigger: Carrier marks vehicle as picked up
   - Method: `sendPickupNotificationToCustomer()`

6. **Delivery Confirmation** (`delivery_confirmation`)
   - Trigger: Carrier marks order as delivered
   - Method: `sendDeliveryConfirmationToCustomer()`

7. **Invoice Sent** (`invoice_sent`)
   - Trigger: Admin dispatches order (auto-generates invoice)
   - Method: `sendInvoiceToCustomer()`

8. **Payment Received** (`payment_received`)
   - Trigger: Payment processed and marked paid
   - Method: `sendPaymentConfirmationToCustomer()`

### Carrier Communications

9. **Quote Request** (`quote_request_carrier`)
   - Trigger: Admin selects carriers and requests quotes
   - Method: `sendQuoteRequestToCarrier()`

10. **Dispatch Notification** (`dispatch_carrier`)
    - Trigger: Admin dispatches order to selected carrier
    - Method: `sendDispatchToCarrier()`

11. **Follow-up Request** (`followup_carrier`)
    - Trigger: Admin requests delivery ETA update
    - Method: `sendFollowUpToCarrier()`

## API Integration Examples

### Quote Request Workflow

```typescript
// app/api/admin/quotes/[id]/send-request/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { handleQuoteRequest } from '@/lib/services/email-integration-example';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { carrierIds, customerData, quoteData } = await request.json();
    
    const results = await handleQuoteRequest({
      quoteId: params.id,
      customerName: customerData.name,
      customerEmail: customerData.email,
      carriers: carrierIds.map(id => ({ id, name: carriers[id].name, email: carriers[id].email })),
      vehicleDetails: quoteData.vehicleDetails,
      pickupCity: quoteData.pickupCity,
      pickupState: quoteData.pickupState,
      deliveryCity: quoteData.deliveryCity,
      deliveryState: quoteData.deliveryState,
      baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
    });

    return NextResponse.json({ success: true, results });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to send emails' }, { status: 500 });
  }
}
```

### Order Dispatch Workflow

```typescript
// app/api/admin/orders/[id]/dispatch/route.ts
import { handleOrderDispatch } from '@/lib/services/email-integration-example';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const orderData = await request.json();
    
    const results = await handleOrderDispatch({
      orderId: params.id,
      ...orderData,
      baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
    });

    return NextResponse.json({ success: true, results });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to send emails' }, { status: 500 });
  }
}
```

## Environment Configuration

The system uses your existing email configuration:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=aixusecases@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM="Central Fleet <noreply@centralfleet.com>"
EMAIL_REPLY_TO=support@centralfleet.com
```

## Variable Replacement

All templates support dynamic variable replacement using `[VARIABLE_NAME]` syntax:

### Common Variables

- `[CUSTOMER_NAME]` - Customer's name
- `[CARRIER_NAME]` - Carrier's name
- `[QUOTE_ID]` - Quote identifier
- `[ORDER_ID]` - Order identifier
- `[VEHICLE_DETAILS]` - Vehicle information
- `[PICKUP_CITY]`, `[PICKUP_STATE]` - Pickup location
- `[DELIVERY_CITY]`, `[DELIVERY_STATE]` - Delivery location
- `[PRICE]`, `[AMOUNT]` - Pricing information
- `[TIMELINE]` - Estimated delivery time
- `[PICKUP_DATE]`, `[ETA_DATE]` - Date information

### Links

- `[QUOTE_LINK]` - Customer quote view link
- `[ORDER_LINK]` - Customer order view link
- `[INVOICE_LINK]` - Customer invoice view link
- `[CARRIER_QUOTE_LINK]` - Carrier quote submission link
- `[CARRIER_ORDER_LINK]` - Carrier order view link

## Testing

### Run Email System Tests

```bash
# Test email configuration and templates
node test-email-simple.js

# Test with full TypeScript environment (after compilation)
node test-email-templates.js
```

### Validate Templates

```typescript
import { emailTemplateService } from '@/lib/services/email-template-service';

// Get all templates
const templates = emailTemplateService.getAllTemplates();

// Get templates by category
const customerTemplates = emailTemplateService.getTemplatesByCategory('customer');
const carrierTemplates = emailTemplateService.getTemplatesByCategory('carrier');

// Get specific template
const template = emailTemplateService.getTemplate('quote_request_carrier');
```

## Error Handling

The service returns consistent result objects:

```typescript
interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  templateId: string;
  recipient: string;
}
```

### Example Error Handling

```typescript
const result = await emailTemplateService.sendQuoteRequestToCarrier(data);

if (result.success) {
  console.log(`Email sent to ${result.recipient}:`, result.messageId);
  // Log success, update database, etc.
} else {
  console.error(`Failed to send email to ${result.recipient}:`, result.error);
  
  // Handle specific errors
  if (result.error?.includes('auth')) {
    // Handle authentication errors
  } else if (result.error?.includes('Template not found')) {
    // Handle template errors
  }
  
  // Retry logic, fallback notifications, etc.
}
```

## Bulk Email Operations

```typescript
// Send multiple emails at once
const emailData = [
  { templateId: 'quote_request_carrier', to: 'carrier1@example.com', variables: {...} },
  { templateId: 'quote_request_carrier', to: 'carrier2@example.com', variables: {...} },
];

const results = await emailTemplateService.sendBulkEmails(emailData);

// Process results
results.forEach((result, index) => {
  if (result.success) {
    console.log(`Email ${index + 1} sent successfully`);
  } else {
    console.error(`Email ${index + 1} failed:`, result.error);
  }
});
```

## Attachment Support

### PDF Attachments

```typescript
// Send invoice with PDF attachment
await emailTemplateService.sendInvoiceToCustomer({
  customerEmail: 'customer@example.com',
  customerName: 'John Doe',
  orderId: 'ORDER-123',
  // ... other fields
  invoiceAttachment: {
    filename: 'invoice-ORDER-123.pdf',
    path: '/path/to/invoice.pdf',
    contentType: 'application/pdf'
  }
});
```

### Embedded Images

```typescript
// Embed image in email HTML
const emailData = {
  templateId: 'custom_template',
  to: 'recipient@example.com',
  variables: { /* variables */ },
  attachments: [{
    filename: 'logo.png',
    path: './assets/logo.png',
    cid: 'logo@centralfleet',
    contentType: 'image/png'
  }]
};

// In your HTML template, reference: <img src="cid:logo@centralfleet" />
```

## Performance Considerations

- **Connection Pooling**: The service reuses SMTP connections for better performance
- **Batch Operations**: Use `sendBulkEmails()` for multiple recipients
- **Async Processing**: All email operations are asynchronous and non-blocking
- **Error Recovery**: Built-in retry logic and graceful degradation

## Security Best Practices

- **Environment Variables**: Sensitive data stored in environment variables
- **Input Validation**: All input data is validated before processing
- **Template Safety**: HTML content is safely constructed to prevent injection
- **SMTP Security**: Uses secure SMTP with authentication
- **Error Logging**: Errors are logged without exposing sensitive information

## Migration from Existing System

If you have existing email code, you can gradually migrate:

1. **Replace Mock Services**: Update imports to use the new email template service
2. **Update Templates**: Move existing templates to the new centralized system
3. **Test Thoroughly**: Use the provided testing utilities
4. **Monitor**: Watch logs and email delivery metrics

## Support and Maintenance

### Updating Templates

To modify templates, edit the `EMAIL_TEMPLATES` array in `email-template-service.ts`:

```typescript
{
  id: 'your_template_id',
  name: 'Your Template Name',
  subject: 'Subject with [VARIABLES]',
  htmlBody: `<html>Your HTML content with [VARIABLES]</html>`,
  textBody: 'Your text content with [VARIABLES]',
  category: 'customer' | 'carrier' | 'admin',
  trigger: 'Description of when this template is used',
}
```

### Adding New Templates

1. Add new template to `EMAIL_TEMPLATES` array
2. Create convenience method in the service class
3. Add integration example
4. Update tests
5. Update this documentation

### Troubleshooting

Common issues and solutions:

- **SMTP Connection Failed**: Check EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE settings
- **Authentication Failed**: Verify EMAIL_USER and EMAIL_PASS credentials
- **Template Not Found**: Ensure templateId exists in EMAIL_TEMPLATES array
- **Variable Not Replaced**: Check variable name matches exactly (case-sensitive)

## Files Created/Modified

- ✅ `lib/services/email-template-service.ts` - Main email service
- ✅ `lib/services/email-integration-example.ts` - Integration examples
- ✅ `lib/services/email-service.ts` - Updated to use new system
- ✅ `test-email-simple.js` - Testing utility
- ✅ `test-email-templates.js` - TypeScript testing utility
- ✅ `docs/EMAIL_SYSTEM_DOCUMENTATION.md` - This documentation

The email template system is now fully integrated and ready for use in your Central Fleet application!