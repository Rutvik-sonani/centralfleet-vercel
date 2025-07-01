# Central Fleet - Quotes Module API Documentation

## Overview
This document outlines the API requirements for the Central Fleet quotes module, designed to integrate with Zoho CRM for lead management, quote generation, and customer relationship management.

## Architecture Overview

```
Frontend (Next.js) ↔ Central Fleet API ↔ Zoho CRM API
                               ↕
                        PostgreSQL Database
```

## Data Models

### Quote Entity Structure
```typescript
interface Quote {
  id: string                    // Format: QT-YYYY-XXXXXX
  customerId: string           // Reference to customer/user
  zohoLeadId?: string          // Zoho CRM Lead ID
  zohoQuoteId?: string         // Zoho CRM Quote ID
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected"
  statusLabel: string
  
  // Route Information
  route: {
    from: string
    to: string
    pickup: {
      address: string
      date: string
      contact: string
      phone: string
      instructions?: string
    }
    delivery: {
      address: string
      date: string
      contact: string
      phone: string
      instructions?: string
    }
  }
  
  // Vehicle Information
  vehicles: Array<{
    id: string
    year: string
    make: string
    model: string
    vin: string
    condition: "running" | "non-running"
    transportType: "open" | "enclosed"
  }>
  
  // Pricing Information (when quote is generated)
  pricing?: {
    pricePerVehicle: number
    totalPrice: number
    validUntil: string
    currency: string
  }
  
  // Service Options
  serviceOptions: {
    expeditedService: boolean
    insuranceRequired: boolean
    specialInstructions?: string
  }
  
  // Timeline
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  
  // Generated Orders (when accepted)
  generatedOrderIds?: string[]
  
  // Attachments
  attachments?: Array<{
    id: string
    fileName: string
    fileType: string
    fileSize: number
    uploadDate: string
    url: string
  }>
  
  // Metadata
  createdAt: string
  updatedAt: string
}
```

### Vehicle Information
```typescript
interface Vehicle {
  id: string
  vin: string
  year: string
  make: string
  model: string
  condition: "running" | "non-running"
  transportType: "open" | "enclosed"
  
  // Additional details for accurate quoting
  dimensions?: {
    length: number
    width: number
    height: number
    weight: number
  }
  
  // Special handling requirements
  specialRequirements?: string[]
}
```

## API Endpoints

### 1. Quote Management

#### GET /api/quotes
Get all quotes for authenticated user with filtering and pagination.

**Query Parameters:**
- `status` (optional): Filter by quote status
- `search` (optional): Search by quote ID, VIN, route, etc.
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page
- `sortBy` (optional, default: 'requestDate'): Sort field
- `sortOrder` (optional, default: 'desc'): Sort direction

**Response:**
```json
{
  "success": true,
  "data": {
    "quotes": Quote[],
    "pagination": {
      "total": 150,
      "page": 1,
      "limit": 20,
      "totalPages": 8
    },
    "summary": {
      "pending": 5,
      "ready": 3,
      "accepted": 8,
      "rejected": 2,
      "totalValue": 45000
    }
  }
}
```

#### GET /api/quotes/{quoteId}
Get specific quote details by ID.

**Response:**
```json
{
  "success": true,
  "data": Quote
}
```

#### POST /api/quotes
Create new quote request and sync with Zoho CRM.

**Request Body:**
```json
{
  "route": {
    "pickup": {
      "address": "123 Main St, Toronto, ON M5V 3A8",
      "date": "2025-01-15",
      "contact": "John Smith",
      "phone": "(416) 555-0123",
      "instructions": "Call before arrival"
    },
    "delivery": {
      "address": "456 Oak Ave, Vancouver, BC V6B 1A1", 
      "date": "2025-01-20",
      "contact": "Jane Doe",
      "phone": "(604) 555-0456"
    }
  },
  "vehicles": [
    {
      "vin": "1HGBH41JXMN109186",
      "year": "2023",
      "make": "Honda",
      "model": "Civic",
      "condition": "running",
      "transportType": "open"
    }
  ],
  "serviceOptions": {
    "expeditedService": false,
    "insuranceRequired": true,
    "specialInstructions": "Handle with care"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "quoteId": "QT-2025-001234",
    "zohoLeadId": "lead_12345",
    "estimatedResponse": "2-4 hours",
    "quote": Quote
  }
}
```

#### PUT /api/quotes/{quoteId}/status
Update quote status (accept/reject).

**Request Body:**
```json
{
  "status": "quote_accepted" | "quote_rejected",
  "rejectionReason": "Price too high" // Required if rejecting
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "quote": Quote,
    "generatedOrders": string[] // If accepted
  }
}
```

### 2. Quote Generation (Admin/Internal)

#### POST /api/quotes/{quoteId}/generate
Generate pricing for a quote request (internal endpoint).

**Request Body:**
```json
{
  "pricing": {
    "pricePerVehicle": 1850,
    "totalPrice": 1850,
    "validUntil": "2025-01-17",
    "currency": "CAD"
  },
  "notes": "Standard transport rate for this route"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "quote": Quote,
    "zohoQuoteId": "quote_67890"
  }
}
```

### 3. File Management

#### POST /api/quotes/{quoteId}/attachments
Upload attachments for a quote.

**Request:** Multipart form data with files

**Response:**
```json
{
  "success": true,
  "data": {
    "attachments": [
      {
        "id": "att_123",
        "fileName": "vehicle_registration.pdf",
        "fileType": "application/pdf",
        "fileSize": 2457600,
        "url": "/api/files/att_123"
      }
    ]
  }
}
```

#### GET /api/quotes/{quoteId}/attachments/{attachmentId}
Download specific attachment.

#### DELETE /api/quotes/{quoteId}/attachments/{attachmentId}
Remove attachment from quote.

### 4. Bulk Operations

#### POST /api/quotes/bulk
Create multiple quotes from uploaded documents or CSV.

**Request Body:**
```json
{
  "source": "csv" | "documents",
  "data": [
    // Array of quote requests
  ]
}
```

## Zoho CRM Integration

### Lead Management

#### Create Lead in Zoho CRM
When a new quote is requested:

```javascript
// Zoho CRM API Call
POST https://www.zohoapis.com/crm/v2/Leads
{
  "data": [
    {
      "Company": user.company,
      "First_Name": user.firstName,
      "Last_Name": user.lastName,
      "Email": user.email,
      "Phone": user.phone,
      "Lead_Source": "Website_Quote_Request",
      "Lead_Status": "Quote_Requested",
      "Custom_Fields": {
        "Quote_ID": "QT-2025-001234",
        "Pickup_Location": "Toronto, ON",
        "Delivery_Location": "Vancouver, BC",
        "Vehicle_Count": 2,
        "Transport_Type": "Open",
        "Service_Type": "Standard"
      }
    }
  ]
}
```

#### Create Quote in Zoho CRM
When pricing is generated:

```javascript
POST https://www.zohoapis.com/crm/v2/Quotes
{
  "data": [
    {
      "Subject": "Vehicle Transport Quote - QT-2025-001234",
      "Quote_Stage": "Draft",
      "Account_Name": {
        "id": "account_id_from_lead"
      },
      "Contact_Name": {
        "id": "contact_id_from_lead"
      },
      "Product_Details": [
        {
          "product": "Vehicle Transport Service",
          "quantity": 2,
          "list_price": 1850,
          "unit_price": 1850,
          "total": 3700
        }
      ],
      "Custom_Fields": {
        "Internal_Quote_ID": "QT-2025-001234",
        "Valid_Until": "2025-01-17",
        "Pickup_Address": "123 Main St, Toronto, ON",
        "Delivery_Address": "456 Oak Ave, Vancouver, BC"
      }
    }
  ]
}
```

### Webhook Configuration

#### Zoho CRM → Central Fleet Webhooks
Set up webhooks in Zoho CRM to sync status updates:

```javascript
// Webhook payload when quote is updated in Zoho
{
  "webhook_type": "quote_updated",
  "data": {
    "zoho_quote_id": "quote_67890",
    "internal_quote_id": "QT-2025-001234",
    "status": "Accepted",
    "updated_fields": ["Quote_Stage", "Modified_Time"]
  }
}
```

#### Central Fleet Webhook Handler
```javascript
POST /api/webhooks/zoho/quotes
{
  "webhook_type": "quote_updated",
  "data": {
    "zoho_quote_id": "quote_67890",
    "internal_quote_id": "QT-2025-001234", 
    "status": "Accepted"
  }
}
```

## Database Schema

### Quotes Table
```sql
CREATE TABLE quotes (
  id VARCHAR(50) PRIMARY KEY,           -- QT-YYYY-XXXXXX
  customer_id INTEGER REFERENCES users(id),
  zoho_lead_id VARCHAR(100),
  zoho_quote_id VARCHAR(100),
  status VARCHAR(20) NOT NULL,
  
  -- Route Information  
  pickup_address TEXT NOT NULL,
  pickup_date DATE,
  pickup_contact VARCHAR(255),
  pickup_phone VARCHAR(20),
  pickup_instructions TEXT,
  
  delivery_address TEXT NOT NULL,
  delivery_date DATE,
  delivery_contact VARCHAR(255),
  delivery_phone VARCHAR(20),
  delivery_instructions TEXT,
  
  -- Pricing
  price_per_vehicle DECIMAL(10,2),
  total_price DECIMAL(10,2),
  currency VARCHAR(3) DEFAULT 'CAD',
  valid_until DATE,
  
  -- Service Options
  expedited_service BOOLEAN DEFAULT FALSE,
  insurance_required BOOLEAN DEFAULT FALSE,
  special_instructions TEXT,
  
  -- Timeline
  request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  response_date TIMESTAMP,
  accepted_date TIMESTAMP,
  rejected_date TIMESTAMP,
  rejection_reason TEXT,
  
  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Quote Vehicles Table
```sql
CREATE TABLE quote_vehicles (
  id SERIAL PRIMARY KEY,
  quote_id VARCHAR(50) REFERENCES quotes(id),
  vin VARCHAR(17) NOT NULL,
  year INTEGER,
  make VARCHAR(100),
  model VARCHAR(100),
  condition VARCHAR(20),
  transport_type VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Quote Attachments Table
```sql
CREATE TABLE quote_attachments (
  id VARCHAR(50) PRIMARY KEY,
  quote_id VARCHAR(50) REFERENCES quotes(id),
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(100),
  file_size INTEGER,
  file_path VARCHAR(500),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Error Handling

### Common Error Responses
```json
{
  "success": false,
  "error": {
    "code": "QUOTE_NOT_FOUND",
    "message": "Quote with ID QT-2025-001234 not found",
    "details": {}
  }
}
```

### Error Codes
- `QUOTE_NOT_FOUND` - Quote doesn't exist
- `INVALID_QUOTE_STATUS` - Cannot perform action in current status
- `ZOHO_SYNC_FAILED` - Failed to sync with Zoho CRM
- `INVALID_VEHICLE_DATA` - Vehicle information incomplete
- `QUOTE_EXPIRED` - Quote has passed valid until date
- `INSUFFICIENT_PERMISSIONS` - User cannot access this quote

## Rate Limiting
- 100 requests per minute per user for quote operations
- 10 file uploads per minute per user
- 1000 requests per hour for webhook endpoints

## Security Considerations
- All quote data is associated with authenticated users
- File uploads are scanned for malware
- Sensitive data is encrypted at rest
- Zoho CRM API keys are stored securely
- Audit logs for all quote status changes

## Implementation Priority

### Phase 1 (Core Functionality)
1. Basic CRUD operations for quotes
2. Quote request creation
3. Status management
4. File attachments

### Phase 2 (Zoho Integration)
1. Lead creation in Zoho CRM
2. Quote synchronization
3. Webhook setup
4. Status sync

### Phase 3 (Advanced Features)
1. Bulk quote processing
2. Advanced filtering and search
3. Analytics and reporting
4. Automated quote generation

## Testing Requirements

### Unit Tests
- Quote creation and validation
- Status transitions
- Pricing calculations
- File upload handling

### Integration Tests  
- Zoho CRM API integration
- Database operations
- File storage operations
- Webhook processing

### End-to-End Tests
- Complete quote request flow
- Quote acceptance/rejection flow
- File upload and download
- Multi-vehicle quote handling