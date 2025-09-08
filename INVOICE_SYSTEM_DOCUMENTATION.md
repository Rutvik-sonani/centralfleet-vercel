# Invoice System Documentation

## Overview

The Central Fleet Transport application uses a comprehensive invoice management system built with Next.js, Prisma ORM, and PostgreSQL. The system handles automatic invoice generation when orders are delivered, dynamic tax calculation based on billing addresses, and integration with Zoho Books for accounting.

## Architecture Overview

```mermaid
graph TB
    A[Order Delivered] --> B[createInvoiceForOrder]
    B --> C[getTaxRates]
    C --> D[TaxRate Database Lookup]
    D --> E[Calculate GST/PST]
    E --> F[Create Invoice & Line Items]
    F --> G[Zoho Books Integration]
    G --> H[Send Notifications]
```

## Core Components

### 1. Invoice Creation Workflow

**Entry Point**: `lib/invoices.ts` - `createInvoiceForOrder()`

When an order reaches "DELIVERED" status, the system automatically:
1. Validates order exists and has quote information
2. Checks for existing invoices (prevents duplicates)
3. Calculates pricing from order/quote data
4. Looks up applicable tax rates
5. Creates invoice record with line items
6. Integrates with Zoho Books (if configured)
7. Triggers user notifications

**Key Files**:
- `lib/invoices.ts` - Main invoice business logic
- `app/api/invoices/route.ts` - REST API endpoints
- `lib/admin/invoices.ts` - Admin management functions

### 2. Tax Calculation System

**Function**: `getTaxRates(deliveryAddress)` in `lib/invoices.ts`

The system uses a sophisticated tax lookup mechanism based on the vehicle delivery location:

#### Tax Rate Lookup Process:
1. **Delivery Address Validation**: Checks delivery address province and country
2. **Database Query**: Searches `TaxRate` table for matching state/country
3. **Fallback Logic**: Uses default Canadian rates (GST: 5%) if no match
4. **Zoho Integration**: Returns Zoho tax ID for accounting system integration

#### Supported Tax Regions:
- **Ontario (ON)**: HST 13% (Harmonized Sales Tax)
- **Quebec (QC)**: GST 5% + QST 9.975% (Quebec Sales Tax)
- **British Columbia (BC)**: GST 5% + PST 7% (Provincial Sales Tax)
- **Alberta (AB)**: GST 5% only
- **Atlantic Provinces (NB, NS, PE, NL)**: HST 15%
- **Saskatchewan/Manitoba**: GST 5% + PST 6%/7%
- **Territories (YT, NT, NU)**: GST 5% only

#### Tax Calculation Formula:
```javascript
const gstAmount = (subtotal * gstRate) / 100
const qstAmount = (subtotal * qstRate) / 100
const hstAmount = (subtotal * hstRate) / 100
const pstAmount = (subtotal * pstRate) / 100
const totalTaxAmount = gstAmount + qstAmount + hstAmount + pstAmount
const totalAmount = subtotal + totalTaxAmount
```

### 3. Database Schema

#### Invoice Table Structure:
```prisma
model Invoice {
  id                Int               @id @default(autoincrement())
  invoiceId         String            @unique // Format: INV-YYYYMMDD-####
  orderId           Int               
  userId            Int               
  status            InvoiceStatus     @default(UNPAID)
  issueDate         DateTime          
  dueDate           DateTime          // 30 days from issue date
  paidDate          DateTime?         
  subtotal          Decimal           
  taxRate           Decimal           // Combined tax rate for legacy compatibility
  taxAmount         Decimal           // Total tax amount
  gstRate           Decimal?          // GST rate percentage
  gstAmount         Decimal?          // GST amount
  qstRate           Decimal?          // QST rate percentage (Quebec)
  qstAmount         Decimal?          // QST amount
  hstRate           Decimal?          // HST rate percentage (Harmonized provinces)
  hstAmount         Decimal?          // HST amount
  pstRate           Decimal?          // PST rate percentage (Provincial)
  pstAmount         Decimal?          // PST amount
  totalAmount       Decimal           
  paymentMethod     String?           
  paymentReference  String?           
  terms             String?           
  notes             String?           
  zohoInvoiceId     String?           // Zoho Books integration
  // Company information fields
  fromCompanyName   String?           
  fromStreetAddress String?           
  // ... other company fields
  lineItems         InvoiceLineItem[] 
  order             Order             
  user              User              
}
```

#### Tax Rates Table:
```prisma
model TaxRate {
  id        Int      @id @default(autoincrement())
  stateCode String   // Province/State code (e.g., 'ON', 'QC', 'BC')
  country   String   // Country code (e.g., 'CA')
  gstRate   Decimal  // GST percentage
  qstRate   Decimal  // QST percentage (Quebec)
  hstRate   Decimal? // HST percentage (Harmonized provinces)
  pstRate   Decimal? // PST percentage (Provincial)
  zohoTaxId String?  // Zoho Books tax ID for integration
}
```

## API Endpoints

### Invoice Management APIs

#### GET `/api/invoices`
**Purpose**: Retrieve user invoices with filtering and pagination

**Query Parameters**:
- `status` - Filter by status (unpaid, paid, overdue, processing, cancelled)
- `summary` - Return summary statistics (true/false)
- `limit` - Number of records to return
- `offset` - Pagination offset
- `search` - Search term for invoice ID, order ID, customer info

**Response**:
```json
{
  "success": true,
  "invoices": [...],
  "total": 150,
  "summary": {
    "total_invoices": 150,
    "unpaid_invoices": 45,
    "paid_invoices": 95,
    "overdue_invoices": 8,
    "processing_invoices": 2,
    "total_amount": 125000.00,
    "unpaid_amount": 35000.00
  }
}
```

#### GET `/api/invoices/[id]`
**Purpose**: Retrieve specific invoice details

**Response**: Full invoice object with line items, order details, and customer information

### Admin APIs

#### GET `/api/admin/invoices`
**Purpose**: Admin invoice management with advanced filtering

**Features**:
- Multi-field search across customer data
- Date range filtering
- Status filtering
- Export functionality
- Bulk operations

## Integration Points

### 1. Zoho Books Integration

**Service**: `lib/services/zoho-books-service.ts`

When an invoice is created, the system automatically:
1. Checks if user has Zoho contact ID
2. Validates user role (CUSTOMER only)
3. Creates corresponding invoice in Zoho Books
4. Updates local invoice with Zoho invoice ID
5. Handles errors gracefully (continues with local invoice if Zoho fails)

**Key Features**:
- Automatic contact synchronization
- Tax ID mapping
- Error resilience
- Billing address integration

### 2. Notification System

**Service**: `lib/notifications.ts`

Invoice status changes trigger notifications:
- **Payment Received**: When invoice marked as paid
- **Overdue Reminder**: When invoice becomes overdue
- **Status Updates**: For all other status changes

## Business Logic

### Invoice ID Generation

Format: `INV-YYYYMMDD-####`
- **YYYYMMDD**: Current date
- **####**: Sequential number (padded to 4 digits)

```javascript
async function generateInvoiceId(): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  
  const lastInvoice = await prisma.invoice.findFirst({
    where: { invoiceId: { startsWith: `INV-${today}-` } },
    orderBy: { invoiceId: 'desc' }
  })
  
  let counter = 1
  if (lastInvoice) {
    counter = parseInt(lastInvoice.invoiceId.slice(-4)) + 1
  }
  
  return `INV-${today}-${counter.toString().padStart(4, '0')}`
}
```

### Pricing Logic

Invoice pricing follows this priority hierarchy:
1. **Order Customer Price** (highest priority) - Latest negotiated price
2. **Quote Total Price** - Divided by number of vehicles
3. **Quote Per-Vehicle Price** - Explicit per-vehicle pricing
4. **Default Fallback** - $1000 (error handling)

### Line Item Generation

The system creates line items based on vehicle information:
- **Description**: "Vehicle Transport Service"
- **Details**: Vehicle specifics (year, make, model, VIN, transport type)
- **Route Information**: Pickup and delivery locations
- **Quantity**: Always 1 per vehicle
- **Pricing**: Calculated subtotal amount

## Status Management

### Invoice Statuses:
- **UNPAID** (default) - Invoice issued, payment pending
- **PAID** - Payment received and processed
- **OVERDUE** - Past due date without payment
- **PROCESSING** - Payment being processed
- **CANCELLED** - Invoice cancelled

### Automatic Status Updates:
- System runs periodic job to mark invoices as OVERDUE
- Payment integration updates status to PAID/PROCESSING
- Admin can manually update statuses

## Error Handling & Resilience

### Transaction Safety:
```javascript
await prisma.$transaction(async (tx) => {
  // Create invoice
  // Create line items
  // Ensure atomicity
})
```

### Fallback Mechanisms:
- **Tax Rates**: Default Canadian rates if lookup fails
- **Zoho Integration**: Continue with local invoice if Zoho fails
- **Pricing**: Default $1000 if no pricing information available
- **Notifications**: Log errors but don't fail invoice creation

## Security Considerations

### Access Control:
- **Organization Support**: Users can only access invoices within their organization
- **Role-Based Access**: ADMIN vs CUSTOMER permissions
- **Data Filtering**: Automatic filtering by user organization

### Data Validation:
- Invoice ID uniqueness enforcement
- Required field validation
- Decimal precision for financial amounts
- Status enum validation

## Performance Optimizations

### Database Indexing:
```sql
-- Key indexes for invoice queries
INDEX(userId)          -- User invoice lookup
INDEX(status)          -- Status filtering
INDEX(issueDate)       -- Date range queries
INDEX(dueDate)         -- Overdue processing
INDEX(invoiceId)       -- Unique invoice lookup
```

### Query Optimizations:
- **Pagination**: LIMIT/OFFSET for large result sets
- **Selective Includes**: Only load required relations
- **Aggregation**: Efficient summary calculations
- **Search Optimization**: Full-text search across multiple fields

## Maintenance & Operations

### Regular Tasks:
1. **Overdue Processing**: Daily job to mark overdue invoices
2. **Zoho Sync**: Periodic synchronization with accounting system
3. **Notification Cleanup**: Archive old notifications
4. **Report Generation**: Monthly/quarterly financial reports

### Monitoring:
- Invoice creation success rates
- Zoho integration health
- Tax calculation accuracy
- Payment processing metrics

---

## Quick Reference

### Key Functions:
- `createInvoice(data)` - Create new invoice
- `createInvoiceForOrder(orderId)` - Auto-create from order
- `getTaxRates(billingAddress)` - Calculate applicable taxes
- `updateInvoiceStatus(id, status)` - Update invoice status
- `getInvoicesByUserId(userId)` - Retrieve user invoices

### Configuration:
- Default tax rates in `getTaxRates()` function
- Company information in `createInvoiceForOrder()`
- Payment terms: "30 days from invoice date"
- Due date: 30 days from issue date

### Error Codes:
- **401**: Unauthorized access
- **404**: Invoice not found
- **500**: Internal server error (with detailed logging)

This documentation provides a comprehensive overview of the invoice system's architecture, functionality, and maintenance requirements for the Central Fleet Transport application.