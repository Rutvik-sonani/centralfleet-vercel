# Document Upload Implementation Guide

## Overview

This document explains the implementation of the document upload functionality in the Central Fleet Management System. The system now supports two types of file management:

1. **Attachments** - Simple file uploads for general purposes
2. **Documents** - Structured document management with business logic

## Key Differences: Attachments vs Documents

### Attachments (`QuoteAttachment`, `OrderAttachment`)
- **Purpose**: General file storage (release forms, photos, etc.)
- **Structure**: Simple metadata
- **Fields**: `fileName`, `filePath`, `fileSize`, `fileType`, `uploadedBy`
- **Use Case**: Quick file uploads without categorization

### Documents (`QuoteDocument`, `OrderDocument`, `CarrierDocument`)
- **Purpose**: Business document management with structured data
- **Structure**: Advanced metadata with business logic
- **Fields**: 
  - `name`, `type`, `url`, `uploadedAt`
  - `expiryDate`, `status`, `verifiedBy`, `verifiedAt`
  - `fileSize`, `mimeType`, `description`, `uploadedBy`
- **Use Case**: Important business documents requiring tracking and verification

## Database Schema

### QuoteDocument Model
```prisma
model QuoteDocument {
  id          String         @id @default(cuid()) @db.VarChar(36)
  quoteId     Int            @map("quote_id")
  name        String         @db.VarChar(255)
  type        DocumentType
  url         String         @db.VarChar(500)
  uploadedAt  DateTime       @default(now()) @map("uploaded_at")
  expiryDate  DateTime?      @map("expiry_date")
  status      DocumentStatus @default(PENDING)
  verifiedBy  String?        @map("verified_by") @db.VarChar(255)
  verifiedAt  DateTime?      @map("verified_at")
  fileSize    Int            @map("file_size")
  mimeType    String         @map("mime_type") @db.VarChar(100)
  description String?
  uploadedBy  Int            @map("uploaded_by")
  quote       Quote          @relation(fields: [quoteId], references: [id], onDelete: Cascade)
  uploader    User           @relation(fields: [uploadedBy], references: [id])
}
```

### OrderDocument Model
```prisma
model OrderDocument {
  id          String         @id @default(cuid()) @db.VarChar(36)
  orderId     Int            @map("order_id")
  name        String         @db.VarChar(255)
  type        DocumentType
  url         String         @db.VarChar(500)
  uploadedAt  DateTime       @default(now()) @map("uploaded_at")
  expiryDate  DateTime?      @map("expiry_date")
  status      DocumentStatus @default(PENDING)
  verifiedBy  String?        @map("verified_by") @db.VarChar(255)
  verifiedAt  DateTime?      @map("verified_at")
  fileSize    Int            @map("file_size")
  mimeType    String         @map("mime_type") @db.VarChar(100)
  description String?
  uploadedBy  Int            @map("uploaded_by")
  order       Order          @relation(fields: [orderId], references: [id], onDelete: Cascade)
  uploader    User           @relation(fields: [uploadedBy], references: [id])
}
```

## Document Types

The system supports the following document types:

```typescript
enum DocumentType {
  INSURANCE        // Insurance Certificate
  REGISTRATION     // Registration Document
  LICENSE          // License Document
  CERTIFICATE      // Certificate
  CONTRACT         // Contract
  INVOICE          // Invoice
  BILL_OF_LADING   // Bill of Lading
  DELIVERY_RECEIPT // Delivery Receipt
  PHOTO            // Photo
  DAMAGE_REPORT    // Damage Report
  INSPECTION       // Inspection Report
  OTHER            // Other
}
```

## Document Status

```typescript
enum DocumentStatus {
  VALID   // Document is valid and verified
  EXPIRED // Document has expired
  PENDING // Document is pending verification
}
```

## API Endpoints

### Quote Documents
- **GET** `/api/quotes/[id]/documents` - Fetch all documents for a quote
- **POST** `/api/quotes/[id]/documents` - Upload a new document for a quote

### Order Documents
- **GET** `/api/orders/[id]/documents` - Fetch all documents for an order
- **POST** `/api/orders/[id]/documents` - Upload a new document for an order

### Request Format (POST)
```typescript
// Multipart form data
{
  file: File,           // Required: The file to upload
  name: string,         // Required: Document name
  type: string,         // Required: Document type (from DocumentType enum)
  expiryDate?: string,  // Optional: Expiry date (YYYY-MM-DD)
  description?: string  // Optional: Document description
}
```

### Response Format
```typescript
{
  success: boolean,
  message: string,
  document: {
    id: string,
    name: string,
    type: string,
    url: string,
    uploadedAt: string,
    expiryDate?: string,
    status: string,
    verifiedBy?: string,
    verifiedAt?: string,
    fileSize: number,
    mimeType: string,
    description?: string,
    uploader: {
      id: string,
      firstName: string,
      lastName: string,
      email: string
    }
  }
}
```

## File Storage Structure

```
public/
└── uploads/
    ├── quotes/
    │   └── {quoteId}/
    │       ├── documents/
    │       │   ├── {uuid1}.pdf    -- Document 1
    │       │   └── {uuid2}.jpg    -- Document 2
    │       └── attachments/
    │           ├── {uuid3}.pdf    -- Attachment 1
    │           └── {uuid4}.png    -- Attachment 2
    └── orders/
        └── {orderId}/
            ├── documents/
            │   ├── {uuid5}.pdf    -- Document 1
            │   └── {uuid6}.jpg    -- Document 2
            └── attachments/
                ├── {uuid7}.pdf    -- Attachment 1
                └── {uuid8}.png    -- Attachment 2
```

## Frontend Components

### DocumentUploadDialog
A reusable dialog component for uploading documents with:
- File selection with drag & drop
- Document type selection
- Expiry date input
- Description field
- Progress tracking
- Validation

**Usage:**
```tsx
<DocumentUploadDialog
  isOpen={showUploadDialog}
  onClose={() => setShowUploadDialog(false)}
  onUploadComplete={loadDocuments}
  entityId={quoteId}
  entityType="quote" // or "order"
/>
```

### DocumentList
A reusable component for displaying documents with:
- Document metadata display
- Status badges (Valid, Expired, Pending)
- Download and view actions
- Upload button integration
- Refresh functionality

**Usage:**
```tsx
<DocumentList
  documents={documents}
  onRefresh={loadDocuments}
  showUploadButton={true}
  onUploadClick={() => setShowUploadDialog(true)}
  title="Documents & Files"
/>
```

## Implementation in Admin Pages

### Quote Details Page (`/admin/quotes/[id]`)
- Documents tab shows `DocumentList` component
- Upload button opens `DocumentUploadDialog`
- Documents are loaded on component mount
- Refresh functionality available

### Order Details Page (`/admin/orders/[id]`)
- Documents tab shows `DocumentList` component
- Upload button opens `DocumentUploadDialog`
- Documents are loaded on component mount
- Refresh functionality available

## File Validation

### Supported File Types
- PDF (`application/pdf`)
- Images (`image/jpeg`, `image/png`, `image/jpg`)
- Word Documents (`application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`)

### File Size Limits
- Maximum file size: 10MB per file
- Validation occurs on both frontend and backend

### Security Features
- UUID-based filename generation
- File type validation
- Size limit enforcement
- Authentication required for uploads
- Proper file path sanitization

## Usage Examples

### Uploading a Document
1. Navigate to a quote or order details page
2. Click on the "Documents" tab
3. Click "Upload Document" button
4. Select a file (PDF, JPG, PNG, DOC, DOCX)
5. Fill in required fields:
   - Document Name
   - Document Type
6. Optionally fill in:
   - Expiry Date
   - Description
7. Click "Upload Document"

### Viewing Documents
1. Navigate to the Documents tab
2. View document list with metadata
3. Click the eye icon to view document
4. Click the download icon to download document
5. Status badges show document validity

### Managing Documents
- Documents are automatically categorized by type
- Expiry dates are tracked and displayed
- Status is automatically updated based on expiry
- Uploader information is displayed
- Documents can be refreshed to get latest data

## Error Handling

### Common Errors
- **File too large**: File exceeds 10MB limit
- **Invalid file type**: File type not supported
- **Missing required fields**: Name or type not provided
- **Upload failed**: Network or server error

### Error Messages
- User-friendly error messages displayed via toast notifications
- Detailed error logging for debugging
- Graceful fallback for failed uploads

## Future Enhancements

### Planned Features
1. **Document Verification Workflow**
   - Admin verification of uploaded documents
   - Verification status tracking
   - Automated expiry notifications

2. **Document Templates**
   - Pre-defined document types
   - Template-based upload forms
   - Required field validation

3. **Bulk Upload**
   - Multiple document upload
   - Batch processing
   - Progress tracking

4. **Document Versioning**
   - Version history tracking
   - Document replacement
   - Change audit trail

5. **Advanced Search**
   - Document search by type, date, status
   - Filtering and sorting
   - Full-text search

## Migration Notes

### From Attachments to Documents
- Existing attachments remain functional
- New document uploads use the enhanced system
- Gradual migration path available
- Both systems can coexist

### Database Migration
- New tables created for documents
- Existing attachment tables unchanged
- No data migration required
- Backward compatibility maintained

## Testing

### Test Cases
1. **File Upload**
   - Valid file types
   - Invalid file types
   - File size limits
   - Required field validation

2. **Document Management**
   - Document listing
   - Document viewing
   - Document downloading
   - Status updates

3. **Error Handling**
   - Network errors
   - Validation errors
   - Server errors

4. **Integration**
   - Quote document upload
   - Order document upload
   - Admin interface integration

## Support

For questions or issues with the document upload system:
1. Check this documentation
2. Review error logs
3. Test with different file types
4. Verify file size limits
5. Contact development team

---

**Last Updated**: January 2025
**Version**: 1.0.0
