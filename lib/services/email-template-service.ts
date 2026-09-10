import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  category: 'customer' | 'carrier' | 'admin';
  trigger: string;
  attachments?: EmailAttachment[];
}

export interface EmailAttachment {
  filename: string;
  path?: string;
  content?: Buffer;
  contentType?: string;
  cid?: string; // For embedded images
}

export interface EmailData {
  templateId: string;
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
  variables: Record<string, string>;
  attachments?: EmailAttachment[];
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  templateId: string;
  recipient: string;
}

// ============================================================================
// DATABASE TEMPLATE SERVICE
// ============================================================================

/**
 * Fetch template from database by template_id
 */
async function getTemplateFromDatabase(templateId: string): Promise<EmailTemplate | null> {
  try {
    console.log(`[EMAIL TEMPLATE SERVICE] 🔍 Fetching template from database: ${templateId}`);
    
    const template = await prisma.notification_templates.findFirst({
      where: {
        template_id: templateId,
        status: 'active'
      }
    });

    if (!template) {
      console.log(`[EMAIL TEMPLATE SERVICE] ❌ Template not found in database: ${templateId}`);
      return null;
    }

    console.log(`[EMAIL TEMPLATE SERVICE] ✅ Template found in database: ${templateId} (${template.name})`);
    
    return {
      id: template.template_id,
      name: template.name,
      subject: template.subject,
      htmlBody: template.htmlBody,
      textBody: template.textBody,
      category: template.category as 'customer' | 'carrier' | 'admin',
      trigger: template.trigger,
      attachments: template.attachments ? (typeof template.attachments === 'string' ? JSON.parse(template.attachments) : template.attachments) : [],
    };
  } catch (error) {
    console.error('[EMAIL TEMPLATE SERVICE] ❌ Error fetching template from database:', error);
    return null;
  }
}

/**
 * Fetch all templates from database by category
 */
async function getTemplatesByCategoryFromDatabase(category: 'customer' | 'carrier' | 'admin'): Promise<EmailTemplate[]> {
  try {
    console.log(`[EMAIL TEMPLATE SERVICE] 🔍 Fetching templates by category from database: ${category}`);
    
    const templates = await prisma.notification_templates.findMany({
      where: {
        category: category,
        status: 'active'
      }
    });

    console.log(`[EMAIL TEMPLATE SERVICE] ✅ Found ${templates.length} templates for category ${category} in database`);

    return templates.map(template => ({
      id: template.template_id,
      name: template.name,
      subject: template.subject,
      htmlBody: template.htmlBody,
      textBody: template.textBody,
      category: template.category as 'customer' | 'carrier' | 'admin',
      trigger: template.trigger,
      attachments: template.attachments ? (typeof template.attachments === 'string' ? JSON.parse(template.attachments) : template.attachments) : [],
    }));
  } catch (error) {
    console.error('[EMAIL TEMPLATE SERVICE] ❌ Error fetching templates by category from database:', error);
    return [];
  }
}

/**
 * Fetch all templates from database
 */
async function getAllTemplatesFromDatabase(): Promise<EmailTemplate[]> {
  try {
    console.log(`[EMAIL TEMPLATE SERVICE] 🔍 Fetching all templates from database`);
    
    const templates = await prisma.notification_templates.findMany({
      where: {
        status: 'active'
      }
    });

    console.log(`[EMAIL TEMPLATE SERVICE] ✅ Found ${templates.length} active templates in database`);

    return templates.map(template => ({
      id: template.template_id,
      name: template.name,
      subject: template.subject,
      htmlBody: template.htmlBody,
      textBody: template.textBody,
      category: template.category as 'customer' | 'carrier' | 'admin',
      trigger: template.trigger,
      attachments: template.attachments ? (typeof template.attachments === 'string' ? JSON.parse(template.attachments) : template.attachments) : [],
    }));
  } catch (error) {
    console.error('[EMAIL TEMPLATE SERVICE] ❌ Error fetching all templates from database:', error);
    return [];
  }
}

// ============================================================================
// FALLBACK STATIC TEMPLATES - Keep as backup
// ============================================================================

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  // 1. Quote Request to Carrier
  {
    id: 'quote_request_carrier',
    name: 'Quote Request to Carrier',
    subject: 'Quote Request – [QUOTE_ID] – [PICKUP_CITY], [PICKUP_STATE] to [DELIVERY_CITY], [DELIVERY_STATE]',
    category: 'carrier',
    trigger: 'Admin selects carrier(s) in the quote section and clicks "Request Quote."',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <p>We have a new transport request:</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Transport Details</h3>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup:</strong> [PICKUP_ADDRESS]</p>
          <p><strong>Delivery:</strong> [DELIVERY_ADDRESS]</p>
        </div>
        
        <p>Please submit your best rate and availability using the link below:</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[CARRIER_QUOTE_LINK]" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Submit Quote</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Dispatch Team</strong></p>
      </div>
    `,
    textBody: `Hello [CARRIER_NAME],

We have a new transport request:

Vehicle(s): [VEHICLE_DETAILS]
Pickup: [PICKUP_ADDRESS]
Delivery: [DELIVERY_ADDRESS]

Please submit your best rate and availability using the link below:
[CARRIER_QUOTE_LINK]

Thank you,
Central Fleet Dispatch Team`
  },

  // 1b. Availability Confirmation Request to Carrier
  {
    id: 'carrier_availability_request',
    name: 'Carrier Availability Check',
    subject: 'Availability Check – [QUOTE_ID] – [PICKUP_CITY], [PICKUP_STATE] to [DELIVERY_CITY], [DELIVERY_STATE]',
    category: 'carrier',
    trigger: 'Admin sends request availability from historical signal card.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        <p>Please confirm if you can complete this shipment at the proposed rate below.</p>
        <p style="margin-top: 0;">If not, please submit your updated quote using the second button.</p>

        <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup:</strong> [PICKUP_ADDRESS]</p>
          <p><strong>Delivery:</strong> [DELIVERY_ADDRESS]</p>
        </div>

        <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 12px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0; color: #1e3a8a;"><strong>Proposed Rate:</strong> $[REQUESTED_AMOUNT]</p>
          <p style="margin: 8px 0 0; color: #1e3a8a;"><strong>Scenario:</strong> [REQUEST_MESSAGE]</p>
        </div>

        <div style="text-align: center; margin: 24px 0;">
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
            <tr>
              <td style="padding-right: 12px;">
                <a
                  href="[CARRIER_QUOTE_LINK_CONFIRM]"
                  style="background: #16a34a; color: white; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 600;"
                >Done at this Price</a>
              </td>
              <td>
                <a
                  href="[CARRIER_QUOTE_LINK_UPDATE]"
                  style="background: #2563eb; color: white; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 600;"
                >Update Quote Price</a>
              </td>
            </tr>
          </table>
        </div>

        <p>Thank you,<br><strong>Central Fleet Dispatch Team</strong></p>
      </div>
    `,
    textBody: `Hello [CARRIER_NAME],

Please confirm if you can complete this shipment at the proposed rate below.
If not, please submit your updated quote using the second option.

Vehicle(s): [VEHICLE_DETAILS]
Pickup: [PICKUP_ADDRESS]
Delivery: [DELIVERY_ADDRESS]

Proposed Rate: $[REQUESTED_AMOUNT]
Scenario:
[REQUEST_MESSAGE]

1) Done at this Price:
[CARRIER_QUOTE_LINK_CONFIRM]

2) Update Quote Price:
[CARRIER_QUOTE_LINK_UPDATE]

Thank you,
Central Fleet Dispatch Team`
  },

  // 2. Quote Request Confirmation to Customer
  {
    id: 'quote_request_confirmation',
    name: 'Quote Request Confirmation to Customer',
    subject: 'Quote Request Received – [QUOTE_ID]',
    category: 'customer',
    trigger: 'Customer submits a quote request via the platform.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <p>We've received your request for a transport quote.</p>
        
        <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3B82F6;">
          <p style="margin: 0;"><strong>We'll get back to you shortly — your quote will be available soon.</strong></p>
        </div>
        
        <p>You can view the status of your request here:</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[QUOTE_LINK]" style="background: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Quote Status</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Team</strong></p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

We've received your request for a transport quote.

We'll get back to you shortly — your quote will be available soon.

You can view the status of your request here: [QUOTE_LINK]

Thank you,
Central Fleet Team`
  },

  // 3. Quote Ready / Sent to Customer
  {
    id: 'quote_ready_customer',
    name: 'Quote Ready / Sent to Customer',
    subject: 'Transport Quote Ready – [QUOTE_ID] – [PICKUP_CITY], [PICKUP_STATE] to [DELIVERY_CITY], [DELIVERY_STATE]',
    category: 'customer',
    trigger: 'Admin finalizes quote and sends it to the customer for approval.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <p>Your transport quote is ready:</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Quote Details</h3>
          <p><strong>Vehicle:</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup:</strong> [PICKUP_ADDRESS]</p>
          <p><strong>Delivery:</strong> [DELIVERY_ADDRESS]</p>
          <p><strong>Rate:</strong> $[PRICE]</p>
          <p><strong>Estimated Transit Time:</strong> [TIMELINE]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[QUOTE_LINK]" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Review and Confirm</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Team</strong></p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

Your transport quote is ready:

Vehicle: [VEHICLE_DETAILS]
Pickup: [PICKUP_ADDRESS]
Delivery: [DELIVERY_ADDRESS]
Rate: $[PRICE]
Estimated Transit Time: [TIMELINE]

Review and confirm here: [QUOTE_LINK]

Thank you,
Central Fleet Team`
  },

  // 4. Quote Accepted Confirmation
  {
    id: 'quote_accepted_confirmation',
    name: 'Quote Accepted Confirmation',
    subject: 'Quote Accepted – [QUOTE_ID] – Order #[ORDER_ID]',
    category: 'customer',
    trigger: 'Customer accepts the quote in the platform.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10B981;">
          <p style="margin: 0;"><strong>We've received your approval for the transport quote.</strong></p>
          <p style="margin: 10px 0 0;"><strong>Your order has been created and confirmed.</strong></p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[ORDER_LINK]" style="background: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Your Order</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Team</strong></p>
        
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

We've received your approval for the transport quote.
Your order has been created and confirmed.

View your order here: [ORDER_LINK]

Thank you,
Central Fleet Team`
  },

  // 5. Order Confirmation
  {
    id: 'order_confirmation',
    name: 'Order Confirmation',
    subject: 'Order Confirmed – [ORDER_ID]',
    category: 'customer',
    trigger: 'Admin confirms the order in the system.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10B981;">
          <p style="margin: 0;"><strong>Your order has been confirmed.</strong></p>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Vehicle:</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup:</strong> [PICKUP_ADDRESS]</p>
          <p><strong>Delivery:</strong> [DELIVERY_ADDRESS]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[ORDER_LINK]" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Your Order</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Team</strong></p>
        
        
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

Your order has been confirmed.

Order Details:
Vehicle: [VEHICLE_DETAILS]
Pickup: [PICKUP_ADDRESS]
Delivery: [DELIVERY_ADDRESS]

View your order here: [ORDER_LINK]

Thank you,
Central Fleet Team`
  },

  // 5.5. Order Status Update (Custom Update)
  {
    id: 'order_status_update',
    name: 'Order Status Update',
    subject: '[CUSTOM_SUBJECT]',
    category: 'customer',
    trigger: 'Admin sends a custom status update to customer.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <div style="background: #e0f2fe; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0EA5E9;">
          <p style="margin: 0; font-size: 16px;"><strong>[CUSTOM_MESSAGE]</strong></p>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Order Number:</strong> [ORDER_NUMBER]</p>
          <p><strong>Current Status:</strong> [ORDER_STATUS]</p>
          <p><strong>Vehicle:</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Route:</strong> [PICKUP_LOCATION] → [DELIVERY_LOCATION]</p>
          <p><strong>Est. Pickup Date:</strong> [ESTIMATED_PICKUP_DATE]</p>
          <p><strong>Est. Delivery Date:</strong> [ESTIMATED_DELIVERY_DATE]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[TRACKING_LINK]" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Track Your Order</a>
        </div>
        
        <p>If you have any questions, please don't hesitate to contact us.</p>
        
        <p>Thank you,<br>
        <strong>Central Fleet Team</strong></p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

[CUSTOM_MESSAGE]

Order Details:
Order Number: [ORDER_NUMBER]
Current Status: [ORDER_STATUS]
Vehicle: [VEHICLE_DETAILS]
Route: [PICKUP_LOCATION] → [DELIVERY_LOCATION]
Est. Pickup Date: [ESTIMATED_PICKUP_DATE]
Est. Delivery Date: [ESTIMATED_DELIVERY_DATE]

Track your order here: [TRACKING_LINK]

If you have any questions, please don't hesitate to contact us.

Thank you,
Central Fleet Team`
  },

  // 6. Pickup Notification (Merged with In-Transit Update)
  {
    id: 'pickup_notification',
    name: 'Pickup Notification (In-Transit Update)',
    subject: 'Vehicle Picked Up – Order #[ORDER_ID]',
    category: 'customer',
    trigger: 'Carrier marks vehicle as "Picked Up" in the system. (Optional)',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #F59E0B;">
          <p style="margin: 0;"><strong>Your vehicle has been picked up and is now in transit to its destination.</strong></p>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Vehicle:</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup Date:</strong> [PICKUP_DATE]</p>
          <p><strong>Estimated Delivery:</strong> [ETA_DATE]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[ORDER_LINK]" style="background: #F59E0B; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Track Your Order</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Team</strong></p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

Your vehicle has been picked up and is now in transit to its destination.

Order Details:
Vehicle: [VEHICLE_DETAILS]
Pickup Date: [PICKUP_DATE]
Estimated Delivery: [ETA_DATE]

Track your order here: [ORDER_LINK]

Thank you,
Central Fleet Team`
  },

  // 7. Delivery Confirmation
  {
    id: 'delivery_confirmation',
    name: 'Delivery Confirmation',
    subject: 'Delivery Completed – Order #[ORDER_ID]',
    category: 'customer',
    trigger: 'Carrier marks order as "Delivered."',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10B981;">
          <p style="margin: 0;"><strong>Your vehicle has been delivered.</strong></p>
          <p style="margin: 10px 0 0;">Please log in to your portal to confirm receipt.</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[ORDER_LINK]" style="background: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Confirm Receipt</a>
        </div>
        
        <p>Thank you for using Central Fleet.</p>
        
        <p style="font-size: 12px; color: #666; margin-top: 30px;">
          <strong>Attachment:</strong> BILL OF LADING (BOL)
        </p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

Your vehicle has been delivered. Please log in to your portal to confirm receipt.

View your order here: [ORDER_LINK]

Thank you for using Central Fleet.

Attachment: BILL OF LADING (BOL)`,
    attachments: [
      {
        filename: 'bill_of_lading.pdf',
        contentType: 'application/pdf'
      }
    ]
  },

  // 8. Invoice Sent (At Dispatch)
  {
    id: 'invoice_sent',
    name: 'Invoice Sent (At Dispatch)',
    subject: 'Invoice – Order #[ORDER_ID]',
    category: 'customer',
    trigger: 'Admin dispatches the order (invoice generated automatically at this stage).',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <p>Please find your invoice attached.</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Vehicle:</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup:</strong> [PICKUP_ADDRESS]</p>
          <p><strong>Delivery:</strong> [DELIVERY_ADDRESS]</p>
          <p><strong>Total:</strong> $[AMOUNT]</p>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Billing Team</strong></p>
        
        <p style="font-size: 12px; color: #666; margin-top: 30px;">
          <strong>Attachment:</strong> INVOICE PDF
        </p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

Please find your invoice attached.

Order Details:
Vehicle: [VEHICLE_DETAILS]
Pickup: [PICKUP_ADDRESS]
Delivery: [DELIVERY_ADDRESS]
Total: $[AMOUNT]

Thank you,
Central Fleet Billing Team

Attachment: INVOICE PDF`,
    attachments: [
      // Intentionally empty: actual invoice PDF bytes are attached at runtime.
    ]
  },

  // 9. Payment Received
  {
    id: 'payment_received',
    name: 'Payment Received',
    subject: 'Payment Confirmation – Invoice #[INVOICE_ID]',
    category: 'customer',
    trigger: 'Payment is processed and marked "Paid" in the system. (Optional)',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10B981;">
          <p style="margin: 0;"><strong>We've received your payment for Invoice #[INVOICE_ID] (Order #[ORDER_ID]).</strong></p>
          <p style="margin: 10px 0 0;">Thank you for your prompt payment.</p>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Payment Details</h3>
          <p><strong>Amount Paid:</strong> [AMOUNT_PAID]</p>
          <p><strong>Payment Date:</strong> [PAYMENT_DATE]</p>
          <p><strong>Payment Method:</strong> [PAYMENT_METHOD]</p>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[ORDER_LINK]" style="background: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Your Order</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Billing Team</strong></p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

We've received your payment for Invoice #[INVOICE_ID] (Order #[ORDER_ID]). Thank you for your prompt payment.

Payment Details:
- Amount Paid: [AMOUNT_PAID]
- Payment Date: [PAYMENT_DATE]
- Payment Method: [PAYMENT_METHOD]
- Vehicle(s): [VEHICLE_DETAILS]

View your order here: [ORDER_LINK]

Thank you,
Central Fleet Billing Team`
  },

  // 10. Dispatch Email to Carrier
  {
    id: 'dispatch_carrier',
    name: 'Dispatch Email to Carrier',
    subject: 'Dispatch – Order #[ORDER_ID] – [PICKUP_CITY], [PICKUP_STATE] to [DELIVERY_CITY], [DELIVERY_STATE]',
    category: 'carrier',
    trigger: 'Admin dispatches the order to the selected carrier.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #F59E0B;">
          <p style="margin: 0;"><strong>You have been dispatched the following order:</strong></p>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup Location:</strong> [PICKUP_ADDRESS]</p>
          <p><strong>Delivery Location:</strong> [DELIVERY_ADDRESS]</p>
          <p><strong>Pickup Contact:</strong> [PICKUP_CONTACT]</p>
          <p><strong>Delivery Contact:</strong> [DELIVERY_CONTACT]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[CARRIER_ORDER_LINK]" style="background: #F59E0B; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Full Details & Confirm</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Dispatch Team</strong></p>
        
        <p style="font-size: 12px; color: #666; margin-top: 30px;">
          <strong>Attachment:</strong> VEHICLE RELEASE FORM
        </p>
      </div>
    `,
    textBody: `Hello [CARRIER_NAME],

You have been dispatched the following order:

Vehicle(s): [VEHICLE_DETAILS]
Pickup Location: [PICKUP_ADDRESS]
Delivery Location: [DELIVERY_ADDRESS]
Pickup Contact: [PICKUP_CONTACT]
Delivery Contact: [DELIVERY_CONTACT]

View full details and confirm here: [CARRIER_ORDER_LINK]

Thank you,
Central Fleet Dispatch Team

Attachment: VEHICLE RELEASE FORM`,
    attachments: [
      {
        filename: 'vehicle_release_form.pdf',
        contentType: 'application/pdf'
      }
    ]
  },

  {
    id: 'carrier_pickup_notification',
    name: 'Carrier Pickup Notification',
    subject: 'Pickup Confirmed – Order #[ORDER_ID]',
    category: 'carrier',
    trigger: 'Carrier pickup event triggers operational email to carrier.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #F59E0B;">
          <p style="margin: 0;"><strong>Pickup has been confirmed for Order #[ORDER_ID].</strong></p>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup Date:</strong> [PICKUP_DATE]</p>
          <p><strong>Estimated Delivery:</strong> [ETA_DATE]</p>
          <p><strong>Pickup Location:</strong> [PICKUP_LOCATION]</p>
          <p><strong>Delivery Location:</strong> [DELIVERY_LOCATION]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[CARRIER_ORDER_LINK]" style="background: #F59E0B; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Order</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Dispatch Team</strong></p>
      </div>
    `,
    textBody: `Hello [CARRIER_NAME],

Pickup has been confirmed for Order #[ORDER_ID].

Vehicle(s): [VEHICLE_DETAILS]
Pickup Date: [PICKUP_DATE]
Estimated Delivery: [ETA_DATE]
Pickup Location: [PICKUP_LOCATION]
Delivery Location: [DELIVERY_LOCATION]

View order: [CARRIER_ORDER_LINK]

Thank you,
Central Fleet Dispatch Team`
  },
  {
    id: 'carrier_delivery_confirmation',
    name: 'Carrier Delivery Confirmation',
    subject: 'Delivery Confirmed – Order #[ORDER_ID]',
    category: 'carrier',
    trigger: 'Carrier delivery event triggers operational email to carrier.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <p>Delivery has been confirmed for Order #[ORDER_ID].</p>

        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;"> 

          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Delivery Date:</strong> [DELIVERY_DATE]</p>
          <p><strong>Delivery Location:</strong> [DELIVERY_LOCATION]</p>
        </div>
      </div>
    `,
    textBody: `Hello [CARRIER_NAME],

Delivery has been confirmed for Order #[ORDER_ID].

Vehicle(s): [VEHICLE_DETAILS]
Delivery Date: [DELIVERY_DATE]
Delivery Location: [DELIVERY_LOCATION]

View order: [CARRIER_ORDER_LINK]

Thank you,
Central Fleet Dispatch Team`
  },

  // 11. Follow-Up Request to Carrier
  {
    id: 'followup_carrier',
    name: 'Follow-Up Request to Carrier',
    subject: 'Update Request – Order #[ORDER_ID] – [PICKUP_CITY], [PICKUP_STATE] to [DELIVERY_CITY], [DELIVERY_STATE]',
    category: 'carrier',
    trigger: 'Admin sends follow-up request to check delivery ETA.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <p>Please provide an update on the current status and expected delivery date for:</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[CARRIER_ORDER_LINK]" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Order Details</a>
        </div>
        
        <p>Thank you,<br>
        <strong>Central Fleet Dispatch Team</strong></p>
      </div>
    `,
    textBody: `Hello [CARRIER_NAME],

Please provide an update on the current status and expected delivery date for:

Vehicle(s): [VEHICLE_DETAILS]

View order details here: [CARRIER_ORDER_LINK]

Thank you,
Central Fleet Dispatch Team`
  },

  // 12. Email Verification for Registration
  {
    id: 'email_verification',
    name: 'Email Verification for Registration',
    subject: 'Welcome to Central Fleet - Verify Your Email',
    category: 'customer',
    trigger: 'User registers with passwordless registration flow.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="background: #3B82F6; color: white; padding: 20px; border-radius: 8px;">
            <h1 style="margin: 0; font-size: 28px;">🚛 Central Fleet</h1>
          </div>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-top: 0;">Welcome [CUSTOMER_NAME]!</h2>
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Thank you for registering with Central Fleet. To complete your account setup, please verify your email address and set up your password.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="[VERIFICATION_LINK]" 
               style="background: #3B82F6; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Verify Email & Set Password
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            This verification link will expire in 24 hours. If you didn't create this account, please ignore this email.
          </p>
        </div>
        
        <div style="text-align: center; color: #999; font-size: 12px;">
          <p>Central Fleet - Trusted Transport Solutions</p>
          <p>If you're having trouble clicking the button, copy and paste this link into your browser:</p>
          <p style="word-break: break-all;">[VERIFICATION_LINK]</p>
        </div>
      </div>
    `,
    textBody: `Welcome to Central Fleet!

Hi [CUSTOMER_NAME],

Thank you for registering with Central Fleet. To complete your account setup, please verify your email address and set up your password.

Click this link to verify your email and set your password: [VERIFICATION_LINK]

This verification link will expire in 24 hours. If you didn't create this account, please ignore this email.

Best regards,
Central Fleet Team`
  },

  // 13. Admin Invitation Email
  {
    id: 'admin_invite',
    name: 'Admin Invitation for Customer Registration',
    subject: 'Central Fleet Account Created - Complete Your Registration',
    category: 'customer',
    trigger: 'Admin creates customer account and invitation is sent.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="background: #3B82F6; color: white; padding: 20px; border-radius: 8px;">
            <h1 style="margin: 0; font-size: 28px;">🚛 Central Fleet</h1>
          </div>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-top: 0;">Welcome to Central Fleet, [CUSTOMER_NAME]!</h2>
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Great news! A Central Fleet account has been created for you and [COMPANY_NAME]. 
            To get started with our transport services, please complete your account setup by verifying your email and creating your password.
          </p>
          
          <div style="background: #e0f2fe; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #0EA5E9;">
            <h3 style="margin-top: 0; color: #333;">What's Next?</h3>
            <ul style="color: #666; margin: 0; padding-left: 20px;">
              <li>Click the button below to verify your email</li>
              <li>Create a secure password for your account</li>
              <li>Start getting quotes for your transport needs</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="[VERIFICATION_LINK]" 
               style="background: #10B981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Complete Account Setup
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            This invitation link will expire in 72 hours. Once you complete your registration, you'll have access to our customer portal where you can request quotes, track shipments, and manage your account.
          </p>
        </div>
        
        <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #F59E0B;">
          <h3 style="margin-top: 0; color: #92400E;">Why Central Fleet?</h3>
          <ul style="color: #92400E; margin: 0; padding-left: 20px;">
            <li>Competitive rates from verified carriers</li>
            <li>Real-time tracking and updates</li>
            <li>24/7 customer support</li>
            <li>Secure and insured transport</li>
          </ul>
        </div>
        
        <div style="text-align: center; color: #999; font-size: 12px;">
          <p>Central Fleet - Trusted Transport Solutions</p>
          <p>If you're having trouble clicking the button, copy and paste this link into your browser:</p>
          <p style="word-break: break-all;">[VERIFICATION_LINK]</p>
          <p>Questions? Contact our support team at support@centralfleet.com</p>
        </div>
      </div>
    `,
    textBody: `Welcome to Central Fleet!

Hi [CUSTOMER_NAME],

Great news! A Central Fleet account has been created for you and [COMPANY_NAME]. To get started with our transport services, please complete your account setup by verifying your email and creating your password.

What's Next?
- Click the link below to verify your email
- Create a secure password for your account  
- Start getting quotes for your transport needs

Complete your account setup: [VERIFICATION_LINK]

This invitation link will expire in 72 hours. Once you complete your registration, you'll have access to our customer portal where you can request quotes, track shipments, and manage your account.

Why Central Fleet?
- Competitive rates from verified carriers
- Real-time tracking and updates
- 24/7 customer support
- Secure and insured transport

Questions? Contact our support team at support@centralfleet.com

Best regards,
Central Fleet Team`
  },

  // 14. Carrier Follow-up Email
  {
    id: 'carrier_follow_up',
    name: 'Carrier Follow-up Email',
    subject: 'Follow-up: Quote Request - [QUOTE_ID]',
    category: 'carrier',
    trigger: 'Admin sends follow-up email to carriers who haven\'t responded.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <p>This is a friendly follow-up regarding our transport request:</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Transport Details</h3>
          <p><strong>Quote ID:</strong> [QUOTE_ID]</p>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Route:</strong> [PICKUP_LOCATION] → [DELIVERY_LOCATION]</p>
        </div>
        
        <div style="background: #e0f2fe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0EA5E9;">
          <p style="margin: 0; font-size: 16px;">[CUSTOM_MESSAGE]</p>
        </div>
        
        <p>We would appreciate your quote for this transport. Please submit your best rate and availability using the link below:</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[CARRIER_QUOTE_LINK]" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Submit Quote</a>
        </div>
        
        <p>If you have any questions or concerns, please don't hesitate to contact us.</p>
        
        <p>Thank you,<br>
        <strong>Central Fleet Dispatch Team</strong></p>
      </div>
    `,
    textBody: `Hello [CARRIER_NAME],

This is a friendly follow-up regarding our transport request:

Quote ID: [QUOTE_ID]
Vehicle(s): [VEHICLE_DETAILS]
Route: [PICKUP_LOCATION] → [DELIVERY_LOCATION]

[CUSTOM_MESSAGE]

We would appreciate your quote for this transport. Please submit your best rate and availability using the link below:
[CARRIER_QUOTE_LINK]

If you have any questions or concerns, please don't hesitate to contact us.

Thank you,
Central Fleet Dispatch Team`
  },

  // 15. Contact Added Notification 
  {
    id: 'contact_added',
    name: 'Contact Added Notification',
    subject: 'New Contact Added - [CUSTOMER_NAME]',
    category: 'admin',
    trigger: 'Admin adds new contact to customer account.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="background: #3B82F6; color: white; padding: 20px; border-radius: 8px;">
            <h1 style="margin: 0; font-size: 28px;">🚛 Central Fleet</h1>
          </div>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-top: 0;">New Contact Added</h2>
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Hi [ADMIN_NAME],
          </p>
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            A new contact has been added to customer <strong>[CUSTOMER_NAME]</strong>:
          </p>
          
          <div style="background: #e0f2fe; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #0EA5E9;">
            <h3 style="margin-top: 0; color: #333;">Contact Details</h3>
            <p style="margin: 5px 0;"><strong>Name:</strong> [CONTACT_NAME]</p>
            <p style="margin: 5px 0;"><strong>Email:</strong> [CONTACT_EMAIL]</p>
            <p style="margin: 5px 0;"><strong>Phone:</strong> [CONTACT_PHONE]</p>
            <p style="margin: 5px 0;"><strong>Role:</strong> [CONTACT_ROLE]</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="[CUSTOMER_LINK]" 
               style="background: #10B981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              View Customer Profile
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            This notification is sent automatically when new contacts are added to customer accounts.
          </p>
        </div>
        
        <div style="text-align: center; color: #999; font-size: 12px;">
          <p>Central Fleet - Admin Notifications</p>
        </div>
      </div>
    `,
    textBody: `New Contact Added - [CUSTOMER_NAME]

Hi [ADMIN_NAME],

A new contact has been added to customer [CUSTOMER_NAME]:

Contact Details:
- Name: [CONTACT_NAME]
- Email: [CONTACT_EMAIL]
- Phone: [CONTACT_PHONE]
- Role: [CONTACT_ROLE]

View customer profile: [CUSTOMER_LINK]

This notification is sent automatically when new contacts are added to customer accounts.

Best regards,
Central Fleet Team`
  },

  // 16. Password Reset Email
  {
    id: 'password_reset',
    name: 'Password Reset Email',
    subject: 'Central Fleet - Forgot Password',
    category: 'customer',
    trigger: 'Customer requests password reset from login page.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="background: #3B82F6; color: white; padding: 20px; border-radius: 8px;">
            <h1 style="margin: 0; font-size: 28px;">🚛 Central Fleet</h1>
          </div>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-top: 0;">Forgot Password Request</h2>
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Hi [CUSTOMER_NAME],
          </p>
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            We received a request to reset your password for your Central Fleet account. If you made this request, click the button below to reset your password.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="[RESET_LINK]" 
               style="background: #DC2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Reset Your Password
            </a>
          </div>
          
          <div style="background: #fef3c7; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #F59E0B;">
            <p style="margin: 0; color: #92400E; font-size: 14px;">
              <strong>Security Note:</strong> This password reset link will expire in 24 hours. If you didn't request this reset, please ignore this email and your password will remain unchanged.
            </p>
          </div>
        </div>
        
        <div style="text-align: center; color: #999; font-size: 12px;">
          <p>Central Fleet - Trusted Transport Solutions</p>
          <p>If you're having trouble clicking the button, copy and paste this link into your browser:</p>
          <p style="word-break: break-all;">[RESET_LINK]</p>
          <p>Questions? Contact our support team at (514) 556-3597</p>
        </div>
      </div>
    `,
    textBody: `Central Fleet - Forgot Password Request

Hi [CUSTOMER_NAME],

We received a request to reset your password for your Central Fleet account. If you made this request, click the link below to reset your password.

Reset your password: [RESET_LINK]

Security Note: This password reset link will expire in 24 hours. If you didn't request this reset, please ignore this email and your password will remain unchanged.

Questions? Contact our support team at (514) 556-3597

Best regards,
Central Fleet Team`
  },

  // 12. Customer Date Update Notification
  {
    id: 'customer_date_update',
    name: 'Customer Date Update Notification',
    subject: 'Schedule Update – Order #[ORDER_ID]',
    category: 'customer',
    trigger: 'Order pickup or delivery dates are updated.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello [CUSTOMER_NAME],</h2>
        
        <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #F59E0B;">
          <p style="margin: 0;"><strong>Important: Your order schedule has been updated for Order #[ORDER_ID].</strong></p>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Schedule Changes</h3>
          <pre style="white-space: pre-line; font-family: Arial, sans-serif;">[UPDATED_DATES]</pre>
        </div>
        
        <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Your Order Details</h3>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup Location:</strong> [PICKUP_LOCATION]</p>
          <p><strong>Delivery Location:</strong> [DELIVERY_LOCATION]</p>
          <p><strong>Current Pickup Date:</strong> [CURRENT_PICKUP_DATE]</p>
          <p><strong>Current Delivery Date:</strong> [CURRENT_DELIVERY_DATE]</p>
          <p><strong>Actual Pickup Date:</strong> [CURRENT_ACTUAL_PICKUP_DATE]</p>
          <p><strong>Actual Delivery Date:</strong> [CURRENT_ACTUAL_DELIVERY_DATE]</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="[CUSTOMER_ORDER_LINK]" style="background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Your Order</a>
        </div>
        
        <p>If you have any questions about these schedule changes, please don't hesitate to contact us.</p>
        
        <p>Thank you for choosing Central Fleet,<br>
        <strong>Central Fleet Team</strong></p>
      </div>
    `,
    textBody: `Hello [CUSTOMER_NAME],

Important: Your order schedule has been updated for Order #[ORDER_ID].

Schedule Changes:
[UPDATED_DATES]

Your Order Details:
Vehicle(s): [VEHICLE_DETAILS]
Pickup Location: [PICKUP_LOCATION]
Delivery Location: [DELIVERY_LOCATION]
Current Pickup Date: [CURRENT_PICKUP_DATE]
Current Delivery Date: [CURRENT_DELIVERY_DATE]
Actual Pickup Date: [CURRENT_ACTUAL_PICKUP_DATE]
Actual Delivery Date: [CURRENT_ACTUAL_DELIVERY_DATE]

View your order: [CUSTOMER_ORDER_LINK]

If you have any questions about these schedule changes, please don't hesitate to contact us.

Thank you for choosing Central Fleet,
Central Fleet Team`,
    attachments: []
  },

  
  // Custom Email Template for custom content
  {
    id: 'custom_email',
    name: 'Custom Email',
    subject: '[CUSTOM_SUBJECT]',
    category: 'customer',
    trigger: 'Custom email with custom content and CC',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #333; margin: 0;">Central Fleet</h1>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 8px; margin-bottom: 20px;">
          [CUSTOM_CONTENT]
        </div>
        
        <p style="color: #666; font-size: 14px; text-align: center;">
          Best regards,<br>
          Central Fleet Team
        </p>
      </div>
    `,
    textBody: `Central Fleet

[CUSTOM_CONTENT]

Best regards,
Central Fleet Team`
  },

  // Custom HTML Email Template for HTML content
  {
    id: 'custom_html_email',
    name: 'Custom HTML Email',
    subject: '[CUSTOM_SUBJECT]',
    category: 'customer',
    trigger: 'Custom email with HTML content and CC',
    htmlBody: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>[CUSTOM_SUBJECT]</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: Arial, sans-serif;">
        [CUSTOM_CONTENT]
      </body>
      </html>
    `,
    textBody: `Central Fleet Invoice

Please find your invoice attached.

Order Details:
Vehicle: [VEHICLE_DETAILS]
Pickup: [PICKUP_ADDRESS]
Delivery: [DELIVERY_ADDRESS]
Total: $[AMOUNT]

You can also view your invoice here: [INVOICE_LINK]

Thank you,
Central Fleet Billing Team

Attachment: INVOICE PDF`
  },

  // 15. Carrier Missed Pickup Date Notification
  {
    id: 'carrier_missed_pickup',
    name: 'Carrier Missed Pickup Date Notification',
    subject: 'Missed Pickup Date - Order [ORDER_ID] ([DAYS_OVERDUE] days overdue)',
    category: 'carrier',
    trigger: 'Daily cron job detects orders where estimated pickup date has passed but actual pickup has not occurred.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
          <h2 style="color: #DC2626; margin-top: 0;">⚠️ MISSED PICKUP DATE</h2>
          <p style="color: #7F1D1D; margin: 0; font-weight: bold;">This order is [DAYS_OVERDUE] days overdue for pickup.</p>
        </div>
        
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <p>We need to address a missed pickup date for the following order:</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Order ID:</strong> [ORDER_ID]</p>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup Location:</strong> [PICKUP_LOCATION]</p>
          <p><strong>Delivery Location:</strong> [DELIVERY_LOCATION]</p>
          <p><strong>Estimated Pickup Date:</strong> [ESTIMATED_PICKUP_DATE]</p>
          <p><strong>Days Overdue:</strong> <span style="color: #DC2626; font-weight: bold;">[DAYS_OVERDUE] days</span></p>
        </div>
        
        <div style="background: #FEF3C7; border: 1px solid #F59E0B; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <h4 style="color: #92400E; margin-top: 0;">Required Actions:</h4>
          <ul style="color: #92400E; margin: 0;">
            <li>Contact us immediately to reschedule pickup</li>
            <li>Provide updated pickup timeline</li>
            <li>Confirm availability for the new pickup date</li>
          </ul>
        </div>
        
        <div style="background: #EFF6FF; border: 1px solid #3B82F6; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <h4 style="color: #1E40AF; margin-top: 0;">Quick Actions:</h4>
          <p style="color: #1E40AF; margin: 0 0 15px 0;">Choose the appropriate action:</p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <a href="[CARRIER_UPDATE_LINK]" style="display: inline-block; background: #3B82F6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Update Pickup & Delivery Dates
            </a>
            <a href="[CARRIER_CONFIRM_PICKUP_LINK]" style="display: inline-block; background: #10B981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Confirm Vehicle Picked Up
            </a>
          </div>
        </div>
        
        <p>Please contact our dispatch team immediately to resolve this issue:</p>
        <p><strong>Phone:</strong> (555) 123-4567<br>
        <strong>Email:</strong> dispatch@centralfleet.com</p>
        
        <p style="color: #666; font-size: 14px;">This is an automated notification. Please respond promptly to avoid service disruptions.</p>
        
        <p>Thank you,<br>
        <strong>Central Fleet Dispatch Team</strong></p>
      </div>
    `,
    textBody: `⚠️ MISSED PICKUP DATE - [DAYS_OVERDUE] DAYS OVERDUE

Hello [CARRIER_NAME],

We need to address a missed pickup date for the following order:

Order ID: [ORDER_ID]
Vehicle(s): [VEHICLE_DETAILS]
Pickup Location: [PICKUP_LOCATION]
Delivery Location: [DELIVERY_LOCATION]
Estimated Pickup Date: [ESTIMATED_PICKUP_DATE]
Days Overdue: [DAYS_OVERDUE] days

REQUIRED ACTIONS:
- Contact us immediately to reschedule pickup
- Provide updated pickup timeline
- Confirm availability for the new pickup date

QUICK ACTIONS:
Choose the appropriate action:

1. Update Pickup & Delivery Dates:
[CARRIER_UPDATE_LINK]

2. Confirm Vehicle Picked Up:
[CARRIER_CONFIRM_PICKUP_LINK]

Contact Information:
Phone: (555) 123-4567
Email: dispatch@centralfleet.com

View Order Details: [CARRIER_ORDER_LINK]

This is an automated notification. Please respond promptly to avoid service disruptions.

Thank you,
Central Fleet Dispatch Team`
  },

  // 16. Carrier Missed Delivery Date Notification
  {
    id: 'carrier_missed_delivery',
    name: 'Carrier Missed Delivery Date Notification',
    subject: 'Missed Delivery Date - Order [ORDER_ID] ([DAYS_OVERDUE] days overdue)',
    category: 'carrier',
    trigger: 'Daily cron job detects orders where estimated delivery date has passed but actual delivery has not occurred.',
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
          <h2 style="color: #DC2626; margin-top: 0;">⚠️ MISSED DELIVERY DATE</h2>
          <p style="color: #7F1D1D; margin: 0; font-weight: bold;">This order is [DAYS_OVERDUE] days overdue for delivery.</p>
        </div>
        
        <h2 style="color: #333;">Hello [CARRIER_NAME],</h2>
        
        <p>We need to address a missed delivery date for the following order:</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #333;">Order Details</h3>
          <p><strong>Order ID:</strong> [ORDER_ID]</p>
          <p><strong>Vehicle(s):</strong> [VEHICLE_DETAILS]</p>
          <p><strong>Pickup Location:</strong> [PICKUP_LOCATION]</p>
          <p><strong>Delivery Location:</strong> [DELIVERY_LOCATION]</p>
          <p><strong>Estimated Delivery Date:</strong> [ESTIMATED_DELIVERY_DATE]</p>
          <p><strong>Days Overdue:</strong> <span style="color: #DC2626; font-weight: bold;">[DAYS_OVERDUE] days</span></p>
        </div>
        
        <div style="background: #FEF3C7; border: 1px solid #F59E0B; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <h4 style="color: #92400E; margin-top: 0;">Required Actions:</h4>
          <ul style="color: #92400E; margin: 0;">
            <li>Contact us immediately to provide delivery update</li>
            <li>Provide updated delivery timeline</li>
            <li>Confirm delivery completion or new delivery date</li>
          </ul>
        </div>
        
        <div style="background: #EFF6FF; border: 1px solid #3B82F6; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <h4 style="color: #1E40AF; margin-top: 0;">Quick Actions:</h4>
          <p style="color: #1E40AF; margin: 0 0 15px 0;">Choose the appropriate action:</p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <a href="[CARRIER_UPDATE_LINK]" style="display: inline-block; background: #3B82F6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Update Delivery Date
            </a>
            <a href="[CARRIER_CONFIRM_DELIVERY_LINK]" style="display: inline-block; background: #10B981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Confirm Vehicle Delivered
            </a>
          </div>
        </div>
        
        <p>Please contact our dispatch team immediately to resolve this issue:</p>
        <p><strong>Phone:</strong> (555) 123-4567<br>
        <strong>Email:</strong> dispatch@centralfleet.com</p>
        
        <p style="color: #666; font-size: 14px;">This is an automated notification. Please respond promptly to avoid service disruptions.</p>
        
        <p>Thank you,<br>
        <strong>Central Fleet Dispatch Team</strong></p>
      </div>
    `,
    textBody: `⚠️ MISSED DELIVERY DATE - [DAYS_OVERDUE] DAYS OVERDUE

Hello [CARRIER_NAME],

We need to address a missed delivery date for the following order:

Order ID: [ORDER_ID]
Vehicle(s): [VEHICLE_DETAILS]
Pickup Location: [PICKUP_LOCATION]
Delivery Location: [DELIVERY_LOCATION]
Estimated Delivery Date: [ESTIMATED_DELIVERY_DATE]
Days Overdue: [DAYS_OVERDUE] days

REQUIRED ACTIONS:
- Contact us immediately to provide delivery update
- Provide updated delivery timeline
- Confirm delivery completion or new delivery date

QUICK ACTIONS:
Choose the appropriate action:

1. Update Delivery Date:
[CARRIER_UPDATE_LINK]

2. Confirm Vehicle Delivered:
[CARRIER_CONFIRM_DELIVERY_LINK]

Contact Information:
Phone: (555) 123-4567
Email: dispatch@centralfleet.com

View Order Details: [CARRIER_ORDER_LINK]

This is an automated notification. Please respond promptly to avoid service disruptions.

Thank you,
Central Fleet Dispatch Team`
  }
];

// ============================================================================
// EMAIL SERVICE CLASS
// ============================================================================

export class EmailTemplateService {
  private transporter: nodemailer.Transporter;
  private isEnabled: boolean;
  private enableUsageLogging: boolean;

  constructor() {
    // Enable emails if all credentials are provided, regardless of environment
    this.isEnabled = !!process.env.EMAIL_HOST && 
                     !!process.env.EMAIL_USER && 
                     !!process.env.EMAIL_PASS;

    // Enable usage logging by default, but with proper data truncation
    this.enableUsageLogging = process.env.ENABLE_TEMPLATE_USAGE_LOGGING !== 'false';

    console.log('[EMAIL TEMPLATE SERVICE] 🚀 Initializing Email Template Service...');
    console.log('[EMAIL TEMPLATE SERVICE] Email configuration status:', {
      enabled: this.isEnabled,
      host: !!process.env.EMAIL_HOST,
      user: !!process.env.EMAIL_USER,
      pass: !!process.env.EMAIL_PASS,
      environment: process.env.NODE_ENV
    });
    console.log('[EMAIL TEMPLATE SERVICE] ✅ Dynamic template system enabled - templates will be fetched from database with static fallback');
    console.log(`[EMAIL TEMPLATE SERVICE] 📊 Template usage logging: ${this.enableUsageLogging ? 'enabled' : 'disabled'}`);

    // Configure nodemailer transport with environment variables
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '465'),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      // Additional Gmail-specific configuration
      ...(process.env.EMAIL_HOST?.includes('gmail') && {
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      }),
    });
  }

  // ============================================================================
  // TEMPLATE MANAGEMENT
  // ============================================================================

  /**
   * Get template by ID - Now uses database with fallback to static templates
   */
  async getTemplate(templateId: string): Promise<EmailTemplate | null> {
    console.log(`[EMAIL TEMPLATE SERVICE] 📧 Getting template: ${templateId}`);
    
    try {
      // Try to get from database first
      const dbTemplate = await getTemplateFromDatabase(templateId);
      if (dbTemplate) {
        console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using database template: ${templateId}`);
        return dbTemplate;
      }
      
      // Fallback to static templates
      console.warn(`[EMAIL TEMPLATE SERVICE] ⚠️ Template ${templateId} not found in database, using static fallback`);
      const staticTemplate = EMAIL_TEMPLATES.find(template => template.id === templateId);
      if (staticTemplate) {
        console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using static fallback template: ${templateId}`);
      } else {
        console.log(`[EMAIL TEMPLATE SERVICE] ❌ Template not found in static templates either: ${templateId}`);
      }
      return staticTemplate || null;
    } catch (error) {
      console.error('[EMAIL TEMPLATE SERVICE] ❌ Error getting template:', error);
      // Fallback to static templates
      const staticTemplate = EMAIL_TEMPLATES.find(template => template.id === templateId);
      if (staticTemplate) {
        console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using static fallback after error: ${templateId}`);
      }
      return staticTemplate || null;
    }
  }

  /**
   * Get template by template_id (database field) - Direct database lookup
   */
  async getTemplateByTemplateId(templateId: string): Promise<EmailTemplate | null> {
    return await getTemplateFromDatabase(templateId);
  }

  /**
   * Get all templates by category - Now uses database with fallback to static templates
   */
  async getTemplatesByCategory(category: 'customer' | 'carrier' | 'admin'): Promise<EmailTemplate[]> {
    console.log(`[EMAIL TEMPLATE SERVICE] 📧 Getting templates by category: ${category}`);
    
    try {
      // Try to get from database first
      const dbTemplates = await getTemplatesByCategoryFromDatabase(category);
      if (dbTemplates.length > 0) {
        console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using ${dbTemplates.length} database templates for category: ${category}`);
        return dbTemplates;
      }
      
      // Fallback to static templates
      console.warn(`[EMAIL TEMPLATE SERVICE] ⚠️ No templates found in database for category ${category}, using static fallback`);
      const staticTemplates = EMAIL_TEMPLATES.filter(template => template.category === category);
      console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using ${staticTemplates.length} static fallback templates for category: ${category}`);
      return staticTemplates;
    } catch (error) {
      console.error('[EMAIL TEMPLATE SERVICE] ❌ Error getting templates by category:', error);
      // Fallback to static templates
      const staticTemplates = EMAIL_TEMPLATES.filter(template => template.category === category);
      console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using ${staticTemplates.length} static fallback templates after error for category: ${category}`);
      return staticTemplates;
    }
  }

  /**
   * List all available templates - Now uses database with fallback to static templates
   */
  async getAllTemplates(): Promise<EmailTemplate[]> {
    console.log(`[EMAIL TEMPLATE SERVICE] 📧 Getting all templates`);
    
    try {
      // Try to get from database first
      const dbTemplates = await getAllTemplatesFromDatabase();
      if (dbTemplates.length > 0) {
        console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using ${dbTemplates.length} database templates`);
        return dbTemplates;
      }
      
      // Fallback to static templates
      console.warn('[EMAIL TEMPLATE SERVICE] ⚠️ No templates found in database, using static fallback');
      console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using ${EMAIL_TEMPLATES.length} static fallback templates`);
      return EMAIL_TEMPLATES;
    } catch (error) {
      console.error('[EMAIL TEMPLATE SERVICE] ❌ Error getting all templates:', error);
      // Fallback to static templates
      console.log(`[EMAIL TEMPLATE SERVICE] ✅ Using ${EMAIL_TEMPLATES.length} static fallback templates after error`);
    return EMAIL_TEMPLATES;
    }
  }

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  /**
   * Ensure attachments are always an array
   */
  private ensureAttachmentsArray(attachments: any): EmailAttachment[] {
    if (!attachments) return [];
    if (Array.isArray(attachments)) return attachments;
    if (typeof attachments === 'string') {
      try {
        const parsed = JSON.parse(attachments);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  // ============================================================================
  // TEMPLATE VARIABLE REPLACEMENT
  // ============================================================================

  /**
   * Replace variables in template content
   */
  private replaceTemplateVariables(content: string, variables: Record<string, string>): string {
    let result = content;
    
    // Replace all [VARIABLE_NAME] patterns with actual values
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`\\[${key.toUpperCase()}\\]`, 'g');
      result = result.replace(regex, value || '');
    });

    // Remove any leftover placeholders so bad template edits don't leak into customer emails
    result = result.replace(/\[[A-Z][A-Z0-9_]*\]/g, '');
    
    return result;
  }

  /**
   * Process template with variables
   */
  private processTemplate(template: EmailTemplate, variables: Record<string, string>) {
    return {
      ...template,
      subject: this.replaceTemplateVariables(template.subject, variables),
      htmlBody: this.replaceTemplateVariables(template.htmlBody, variables),
      textBody: this.replaceTemplateVariables(template.textBody, variables),
    };
  }

  // ============================================================================
  // TEMPLATE USAGE LOGGING
  // ============================================================================

  /**
   * Log template usage to database
   */
  private async logTemplateUsage(templateId: string, templateVersion: number, emailLogId: string, variables: Record<string, string>, usedBy: number = 1): Promise<void> {
    try {
        console.log(`[EMAIL TEMPLATE SERVICE] 📊 Logging template usage: ${templateId} (version ${templateVersion})`);
        console.log(`[EMAIL TEMPLATE SERVICE] 📊 Variables to log: ${Object.keys(variables).length} variables`);
      
      // Get the template ID from database
      const template = await prisma.notification_templates.findFirst({
        where: { template_id: templateId }
      });

      if (template) {
        // Conservative truncation to prevent database column length issues
        const truncatedVariables = Object.keys(variables).reduce((acc, key) => {
          const value = variables[key];
          // Limit each variable value to 200 characters and limit total variables to 5
          if (Object.keys(acc).length >= 5) return acc; // Limit to 5 variables max
          acc[key] = value.length > 200 ? value.substring(0, 200) + '...' : value;
          return acc;
        }, {} as Record<string, string>);

        // Ensure the entire JSON object is small
        const jsonString = JSON.stringify(truncatedVariables);
        console.log(`[EMAIL TEMPLATE SERVICE] 📊 Truncated variables size: ${jsonString.length} characters`);
        
        if (jsonString.length > 1000) {
          // If still too large, keep only the first 3 variables
          const limitedVariables = Object.keys(truncatedVariables).slice(0, 3).reduce((acc, key) => {
            acc[key] = truncatedVariables[key];
            return acc;
          }, {} as Record<string, string>);
          
          console.log(`[EMAIL TEMPLATE SERVICE] 📊 Using limited variables (3 max) due to size`);
          
          await prisma.template_usage_logs.create({
            data: {
              template_id: template.id,
              template_version: templateVersion,
              email_log_id: emailLogId?.substring(0, 30), // Ensure email_log_id fits in VarChar(30)
              used_by: usedBy,
              variables_used: limitedVariables
            }
          });
        } else {
          console.log(`[EMAIL TEMPLATE SERVICE] 📊 Using all truncated variables`);
          
          await prisma.template_usage_logs.create({
            data: {
              template_id: template.id,
              template_version: templateVersion,
              email_log_id: emailLogId?.substring(0, 30), // Ensure email_log_id fits in VarChar(30)
              used_by: usedBy,
              variables_used: truncatedVariables
            }
          });
        }
        console.log(`[EMAIL TEMPLATE SERVICE] ✅ Template usage logged successfully: ${templateId}`);
      } else {
        console.log(`[EMAIL TEMPLATE SERVICE] ⚠️ Template not found for usage logging: ${templateId}`);
      }
    } catch (error) {
      console.error('[EMAIL TEMPLATE SERVICE] ❌ Error logging template usage:', error);
      // Don't throw error as this is just logging
    }
  }

  // ============================================================================
  // EMAIL SENDING
  // ============================================================================

  /**
   * Send email using specified template
   */
  async sendEmail(emailData: EmailData): Promise<EmailResult> {
    const { templateId, to, cc, bcc, replyTo, variables, attachments } = emailData;
    
    console.log(`[EMAIL TEMPLATE SERVICE] 📧 Sending email with template: ${templateId} to: ${Array.isArray(to) ? to.join(', ') : to}`);
    
    try {
      // Get template from database with fallback
      const template = await this.getTemplate(templateId);
      if (!template) {
        console.log(`[EMAIL TEMPLATE SERVICE] ❌ Template not found: ${templateId}`);
        return {
          success: false,
          error: `Template not found: ${templateId}`,
          templateId,
          recipient: Array.isArray(to) ? to.join(', ') : to,
        };
      }
      
      console.log(`[EMAIL TEMPLATE SERVICE] ✅ Template found: ${template.name} (${templateId})`);
      console.log(`[EMAIL TEMPLATE SERVICE] 📎 Template attachments:`, template.attachments ? (Array.isArray(template.attachments) ? `${template.attachments.length} items` : typeof template.attachments) : 'none');

      // Process template with variables
      const processedTemplate = this.processTemplate(template, variables);

      // Prepare email options
      const templateAttachments =
        templateId === "invoice_sent" ? [] : this.ensureAttachmentsArray(template.attachments)

      const mailOptions = {
        from: process.env.EMAIL_FROM || `"Central Fleet" <${process.env.EMAIL_USER}>`,
        to,
        cc,
        bcc,
        replyTo: replyTo || process.env.EMAIL_REPLY_TO,
        subject: processedTemplate.subject,
        html: processedTemplate.htmlBody,
        text: processedTemplate.textBody,
        attachments: [
          ...templateAttachments,
          ...(attachments || [])
        ],
      };

      // Send email if enabled
      if (!this.isEnabled) {
        console.log('[EMAIL TEMPLATE SERVICE] Email service disabled, logging email:', {
          templateId,
          to: mailOptions.to,
          subject: mailOptions.subject,
          variables: Object.keys(variables),
        });
        
        return {
          success: true,
          messageId: `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          templateId,
          recipient: Array.isArray(to) ? to.join(', ') : to,
        };
      }

      // Verify transporter connection
      await this.transporter.verify();

      // Send the email
      const info = await this.transporter.sendMail(mailOptions);

      console.log('[EMAIL TEMPLATE SERVICE] Email sent successfully:', {
        templateId,
        messageId: info.messageId,
        to: mailOptions.to,
        subject: mailOptions.subject,
      });

      // Log template usage to database (if enabled)
      if (this.enableUsageLogging) {
        await this.logTemplateUsage(templateId, 1, info.messageId || '', variables);
      } else {
        console.log(`[EMAIL TEMPLATE SERVICE] 📊 Template usage logging disabled: ${templateId}`);
      }

      return {
        success: true,
        messageId: info.messageId,
        templateId,
        recipient: Array.isArray(to) ? to.join(', ') : to,
      };

    } catch (error) {
      console.error('[EMAIL TEMPLATE SERVICE] Failed to send email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        templateId,
        recipient: Array.isArray(to) ? to.join(', ') : to,
      };
    }
  }

  /**
   * Send bulk emails
   */
  async sendBulkEmails(emails: EmailData[]): Promise<EmailResult[]> {
    const results = await Promise.allSettled(
      emails.map(email => this.sendEmail(email))
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        const email = emails[index];
        return {
          success: false,
          error: result.reason?.message || 'Failed to send email',
          templateId: email.templateId,
          recipient: Array.isArray(email.to) ? email.to.join(', ') : email.to,
        };
      }
    });
  }

  // ============================================================================
  // CONVENIENCE METHODS FOR EACH TEMPLATE
  // ============================================================================

  /**
   * Send quote request to carrier
   */
  async sendQuoteRequestToCarrier(data: {
    carrierEmail: string;
    carrierName: string;
    quoteId: string;
    pickupLocation: string;
    deliveryLocation: string;
    vehicleDetails: string;
    carrierQuoteLink: string;
  }): Promise<EmailResult> {
    // Parse location strings to extract city and state for subject line
    const parseLocation = (location: string | undefined | null) => {
      if (!location) {
        return { city: 'Location TBD', state: '' };
      }
      const parts = location.split(', ');
      return {
        city: parts[0] || location,
        state: parts[1] || ''
      };
    };
    
    const pickup = parseLocation(data.pickupLocation);
    const delivery = parseLocation(data.deliveryLocation);
    
    return this.sendEmail({
      templateId: 'quote_request_carrier',
      to: data.carrierEmail,
      variables: {
        CARRIER_NAME: data.carrierName,
        QUOTE_ID: data.quoteId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_CITY: pickup.city,
        PICKUP_STATE: pickup.state,
        DELIVERY_CITY: delivery.city,
        DELIVERY_STATE: delivery.state,
        PICKUP_ADDRESS: data.pickupLocation,
        DELIVERY_ADDRESS: data.deliveryLocation,
        CARRIER_QUOTE_LINK: data.carrierQuoteLink,
      },
    });
  }

  /**
   * Send availability check request to carrier
   */
  async sendAvailabilityRequestToCarrier(data: {
    carrierEmail: string;
    carrierName: string;
    quoteId: string;
    pickupLocation: string;
    deliveryLocation: string;
    vehicleDetails: string;
    carrierQuoteLink: string;
    requestMessage?: string;
    requestedAmount?: string | null;
  }): Promise<EmailResult> {
    const parseLocation = (location: string | undefined | null) => {
      if (!location) return { city: 'Location TBD', state: '' };
      const parts = location.split(', ');
      return {
        city: parts[0] || location,
        state: parts[1] || ''
      };
    };

    const pickup = parseLocation(data.pickupLocation);
    const delivery = parseLocation(data.deliveryLocation);

    const safeRequestedAmount = data.requestedAmount ? String(data.requestedAmount) : '';
    const carrierQuoteLinkBase = data.carrierQuoteLink;
    const carrierQuoteLinkConfirm = safeRequestedAmount
      ? `${carrierQuoteLinkBase}?mode=confirm&prefillAmount=${encodeURIComponent(safeRequestedAmount)}`
      : `${carrierQuoteLinkBase}?mode=confirm`;
    const carrierQuoteLinkUpdate = `${carrierQuoteLinkBase}?mode=update`;

    return this.sendEmail({
      templateId: 'carrier_availability_request',
      to: data.carrierEmail,
      variables: {
        CARRIER_NAME: data.carrierName,
        QUOTE_ID: data.quoteId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_CITY: pickup.city,
        PICKUP_STATE: pickup.state,
        DELIVERY_CITY: delivery.city,
        DELIVERY_STATE: delivery.state,
        PICKUP_ADDRESS: data.pickupLocation,
        DELIVERY_ADDRESS: data.deliveryLocation,
        CARRIER_QUOTE_LINK_CONFIRM: carrierQuoteLinkConfirm,
        CARRIER_QUOTE_LINK_UPDATE: carrierQuoteLinkUpdate,
        REQUEST_MESSAGE: data.requestMessage || 'Please confirm availability for this shipment or provide an updated quote.',
        REQUESTED_AMOUNT: data.requestedAmount || safeRequestedAmount || '0',
      },
    });
  }

  /**
   * Send quote confirmation to customer
   */
  async sendQuoteConfirmationToCustomer(data: {
    customerEmail: string;
    customerName: string;
    quoteId: string;
    pickupLocation: string;
    deliveryLocation: string;
    vehicleDetails: string;
    customerPortalLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'quote_request_confirmation',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        QUOTE_ID: data.quoteId,
        QUOTE_LINK: data.customerPortalLink,
      },
    });
  }

  /**
   * Send quote ready notification to customer
   */
  async sendQuoteReadyToCustomer(data: {
    customerEmail: string;
    customerName: string;
    quoteId: string;
    vehicleDetails: string;
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    pickupAddress: string;
    deliveryAddress: string;
    price: string;
    timeline: string;
    quoteLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'quote_ready_customer',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        QUOTE_ID: data.quoteId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_CITY: data.pickupCity,
        PICKUP_STATE: data.pickupState,
        DELIVERY_CITY: data.deliveryCity,
        DELIVERY_STATE: data.deliveryState,
        PICKUP_ADDRESS: data.pickupAddress,
        DELIVERY_ADDRESS: data.deliveryAddress,
        PRICE: data.price,
        TIMELINE: data.timeline,
        QUOTE_LINK: data.quoteLink,
      },
    });
  }

  /**
   * Send quote accepted confirmation to customer
   */
  async sendQuoteAcceptedToCustomer(data: {
    customerEmail: string;
    customerName: string;
    quoteId: string;
    orderId: string;
    orderLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'quote_accepted_confirmation',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        QUOTE_ID: data.quoteId,
        ORDER_ID: data.orderId,
        ORDER_LINK: data.orderLink,
      },
    });
  }

  /**
   * Send quote notification to customer
   */
  async sendQuoteNotificationToCustomer(data: {
    customerEmail: string;
    customerName: string;
    quoteId: string;
    vehicleDetails: string;
    pickupLocation: string;
    deliveryLocation: string;
    notificationMessage: string;
    quoteLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'quote_request_confirmation',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        QUOTE_ID: data.quoteId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_LOCATION: data.pickupLocation,
        DELIVERY_LOCATION: data.deliveryLocation,
        NOTIFICATION_MESSAGE: data.notificationMessage,
        QUOTE_LINK: data.quoteLink,
      },
    });
  }

  /**
   * Send order confirmation to customer
   */
  async sendOrderConfirmationToCustomer(data: {
    customerEmail: string;
    customerName: string;
    orderId: string;
    quoteId: string;
    pickupLocation: string;
    deliveryLocation: string;
    vehicleDetails: string;
    estimatedPickupDate: string;
    estimatedDeliveryDate: string;
    trackingLink: string;
  }): Promise<EmailResult> {
    // Parse location strings to extract city and state for subject line
    const parseLocation = (location: string) => {
      const parts = location.split(', ');
      return {
        city: parts[0] || location,
        state: parts[1] || ''
      };
    };
    
    const pickup = parseLocation(data.pickupLocation);
    const delivery = parseLocation(data.deliveryLocation);
    
    return this.sendEmail({
      templateId: 'order_confirmation',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_CITY: pickup.city,
        PICKUP_STATE: pickup.state,
        DELIVERY_CITY: delivery.city,
        DELIVERY_STATE: delivery.state,
        PICKUP_ADDRESS: data.pickupLocation,
        DELIVERY_ADDRESS: data.deliveryLocation,
        ORDER_LINK: data.trackingLink,
      },
    });
  }

  /**
   * Send pickup notification to customer
   */
  async sendPickupNotificationToCustomer(data: {
    customerEmail: string;
    customerName: string;
    orderId: string;
    vehicleDetails: string;
    carrierName: string;
    pickupDate: string;
    estimatedDeliveryDate: string;
    trackingInfo: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'pickup_notification',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_DATE: data.pickupDate,
        ETA_DATE: data.estimatedDeliveryDate,
        ORDER_LINK: `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${data.orderId}`,
      },
    });
  }

  /**
   * Send delivery confirmation to customer
   */
  async sendDeliveryConfirmationToCustomer(data: {
    customerEmail: string;
    customerName: string;
    orderId: string;
    vehicleDetails: string;
    deliveryDate: string;
    deliveryLocation: string;
    bolAttachment?: EmailAttachment;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'delivery_confirmation',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        DELIVERY_DATE: data.deliveryDate,
        DELIVERY_LOCATION: data.deliveryLocation,
        ORDER_LINK: `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${data.orderId}`,
      },
      attachments: data.bolAttachment ? [data.bolAttachment] : undefined,
    });
  }

  /**
   * Send invoice to customer
   */
  async sendInvoiceToCustomer(data: {
    customerEmail: string;
    customerName: string;
    orderId: string;
    vehicleDetails: string;
    pickupAddress: string;
    deliveryAddress: string;
    amount: string;
    invoiceLink: string;
    ccEmails: string[];
    invoiceAttachment?: EmailAttachment;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'invoice_sent',
      to: data.customerEmail,
      cc: data.ccEmails,
      variables: {
        CUSTOMER_NAME: data.customerName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_ADDRESS: data.pickupAddress,
        DELIVERY_ADDRESS: data.deliveryAddress,
        AMOUNT: data.amount,
        INVOICE_LINK: data.invoiceLink,
      },
      attachments: data.invoiceAttachment ? [data.invoiceAttachment] : undefined,
    });
  }

  /**
   * Send payment confirmation to customer
   */
  async sendPaymentConfirmationToCustomer(data: {
    customerEmail: string;
    customerName: string;
    invoiceId: string;
    orderId: string;
    amountPaid: string;
    paymentDate: string;
    paymentMethod: string;
    vehicleDetails: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'payment_received',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        INVOICE_ID: data.invoiceId,
        ORDER_ID: data.orderId,
        AMOUNT_PAID: data.amountPaid,
        PAYMENT_DATE: data.paymentDate,
        PAYMENT_METHOD: data.paymentMethod,
        VEHICLE_DETAILS: data.vehicleDetails,
        ORDER_LINK: `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${data.orderId}`,
      },
    });
  }

  /**
   * Send dispatch notification to carrier
   */
  async sendDispatchToCarrier(data: {
    carrierEmail: string;
    carrierName: string;
    orderId: string;
    vehicleDetails: string;
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    pickupAddress: string;
    deliveryAddress: string;
    pickupContact: string;
    deliveryContact: string;
    carrierOrderLink: string;
    vehicleReleaseForm?: EmailAttachment;
    /** Order uploads (`order_documents`) and similar; merged with release form for carrier dispatch. */
    extraAttachments?: EmailAttachment[];
  }): Promise<EmailResult> {
    const attachments: EmailAttachment[] = []
    if (data.vehicleReleaseForm) attachments.push(data.vehicleReleaseForm)
    if (data.extraAttachments?.length) attachments.push(...data.extraAttachments)

    return this.sendEmail({
      templateId: 'dispatch_carrier',
      to: data.carrierEmail,
      variables: {
        CARRIER_NAME: data.carrierName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_CITY: data.pickupCity,
        PICKUP_STATE: data.pickupState,
        DELIVERY_CITY: data.deliveryCity,
        DELIVERY_STATE: data.deliveryState,
        PICKUP_ADDRESS: data.pickupAddress,
        DELIVERY_ADDRESS: data.deliveryAddress,
        PICKUP_CONTACT: data.pickupContact,
        DELIVERY_CONTACT: data.deliveryContact,
        CARRIER_ORDER_LINK: data.carrierOrderLink,
      },
      attachments: attachments.length ? attachments : undefined,
    });
  }

  /**
   * Send follow-up request to carrier
   */
  async sendFollowUpToCarrier(data: {
    carrierEmail: string;
    carrierName: string;
    orderId: string;
    vehicleDetails: string;
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    carrierOrderLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'followup_carrier',
      to: data.carrierEmail,
      variables: {
        CARRIER_NAME: data.carrierName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_CITY: data.pickupCity,
        PICKUP_STATE: data.pickupState,
        DELIVERY_CITY: data.deliveryCity,
        DELIVERY_STATE: data.deliveryState,
        CARRIER_ORDER_LINK: data.carrierOrderLink,
      },
    });
  }

  /**
   * Send order status update to customer
   */
  async sendOrderStatusUpdateToCustomer(data: {
    customerEmail: string;
    customerName: string;
    orderId: string;
    orderNumber: string;
    subject: string;
    message: string;
    status: string;
    pickupLocation: string;
    deliveryLocation: string;
    estimatedPickupDate?: string;
    estimatedDeliveryDate?: string;
    vehicle: string;
    trackingLink?: string;
  }): Promise<EmailResult> {
    const trackingLink = data.trackingLink || `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${data.orderId}`;
    
    return this.sendEmail({
      templateId: 'order_status_update',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        ORDER_NUMBER: data.orderNumber,
        CUSTOM_SUBJECT: data.subject,
        CUSTOM_MESSAGE: data.message,
        ORDER_STATUS: data.status,
        VEHICLE_DETAILS: data.vehicle,
        PICKUP_LOCATION: data.pickupLocation,
        DELIVERY_LOCATION: data.deliveryLocation,
        ESTIMATED_PICKUP_DATE: data.estimatedPickupDate || '',
        ESTIMATED_DELIVERY_DATE: data.estimatedDeliveryDate || '',
        TRACKING_LINK: trackingLink,
      },
    });
  }

  /**
   * Send email verification for registration
   */
  async sendEmailVerification(data: {
    customerEmail: string;
    customerName: string;
    verificationLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'email_verification',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        VERIFICATION_LINK: data.verificationLink,
      },
    });
  }

  /**
   * Send admin invitation for customer registration
   */
  async sendAdminInvitation(data: {
    customerEmail: string;
    customerName: string;
    companyName: string;
    verificationLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'admin_invite',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        COMPANY_NAME: data.companyName,
        VERIFICATION_LINK: data.verificationLink,
      },
    });
  }

  /**
   * Send follow-up email to carrier for quote request
   */
  async sendCarrierFollowUpEmail(data: {
    carrierEmail: string;
    carrierName: string;
    quoteId: string;
    subject: string;
    message: string;
    vehicleDetails: string;
    pickupLocation: string;
    deliveryLocation: string;
    carrierQuoteLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'carrier_follow_up',
      to: data.carrierEmail,
      variables: {
        CARRIER_NAME: data.carrierName,
        QUOTE_ID: data.quoteId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_LOCATION: data.pickupLocation,
        DELIVERY_LOCATION: data.deliveryLocation,
        CUSTOM_MESSAGE: data.message,
        CARRIER_QUOTE_LINK: data.carrierQuoteLink,
      },
    });
  }

  /**
   * Send password reset email to customer
   */
  async sendPasswordReset(data: {
    customerEmail: string;
    customerName: string;
    resetLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'password_reset',
      to: data.customerEmail,
      variables: {
        CUSTOMER_NAME: data.customerName,
        RESET_LINK: data.resetLink,
      },
    });
  }

  /**
   * Send custom email with custom content and CC
   */
  async sendCustomEmail(data: {
    to: string;
    cc?: string;
    subject: string;
    content: string;
    templateData?: any;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'custom_email',
      to: data.to,
      cc: data.cc,
      variables: {
        CUSTOM_SUBJECT: data.subject,
        CUSTOM_CONTENT: data.content,
        ...data.templateData
      }
    });
  }

  /**
   * Send missed pickup date notification to carrier
   */
  async sendMissedPickupNotification(data: {
    carrierEmail: string;
    carrierName: string;
    orderId: string;
    vehicleDetails: string;
    pickupLocation: string;
    deliveryLocation: string;
    estimatedPickupDate: string;
    daysOverdue: number;
    carrierOrderLink: string;
    carrierUpdateLink: string;
    carrierConfirmPickupLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'carrier_missed_pickup',
      to: data.carrierEmail,
      variables: {
        CARRIER_NAME: data.carrierName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_LOCATION: data.pickupLocation,
        DELIVERY_LOCATION: data.deliveryLocation,
        ESTIMATED_PICKUP_DATE: data.estimatedPickupDate,
        DAYS_OVERDUE: data.daysOverdue.toString(),
        CARRIER_ORDER_LINK: data.carrierOrderLink,
        CARRIER_UPDATE_LINK: data.carrierUpdateLink,
        CARRIER_CONFIRM_PICKUP_LINK: data.carrierConfirmPickupLink,
      },
    });
  }

  /**
   * Send missed delivery date notification to carrier
   */
  async sendMissedDeliveryNotification(data: {
    carrierEmail: string;
    carrierName: string;
    orderId: string;
    vehicleDetails: string;
    pickupLocation: string;
    deliveryLocation: string;
    estimatedDeliveryDate: string;
    daysOverdue: number;
    carrierOrderLink: string;
    carrierUpdateLink: string;
    carrierConfirmDeliveryLink: string;
  }): Promise<EmailResult> {
    return this.sendEmail({
      templateId: 'carrier_missed_delivery',
      to: data.carrierEmail,
      variables: {
        CARRIER_NAME: data.carrierName,
        ORDER_ID: data.orderId,
        VEHICLE_DETAILS: data.vehicleDetails,
        PICKUP_LOCATION: data.pickupLocation,
        DELIVERY_LOCATION: data.deliveryLocation,
        ESTIMATED_DELIVERY_DATE: data.estimatedDeliveryDate,
        DAYS_OVERDUE: data.daysOverdue.toString(),
        CARRIER_ORDER_LINK: data.carrierOrderLink,
        CARRIER_UPDATE_LINK: data.carrierUpdateLink,
        CARRIER_CONFIRM_DELIVERY_LINK: data.carrierConfirmDeliveryLink,
      },
    });
  }
}

// ============================================================================
// EXPORT SINGLETON INSTANCE
// ============================================================================

export const emailTemplateService = new EmailTemplateService();
export default emailTemplateService;