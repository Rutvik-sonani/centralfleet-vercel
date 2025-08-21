# Document Upload System

## Overview

The document upload system provides a comprehensive solution for managing documents related to orders and quotes in the Central Fleet application. The system is built without requiring any schema changes and uses the existing `order_documents` and `quote_documents` tables.

## Features

### Core Functionality
- **File Upload**: Drag & drop interface with file selection
- **File Validation**: Type and size validation (PDF, JPG, PNG, DOC, DOCX, max 10MB)
- **Document Categorization**: 12 different document types for proper organization
- **Document Management**: View, download, and preview documents
- **User Tracking**: Track who uploaded each document
- **Responsive Design**: Works on both desktop and mobile devices

### Document Types Supported
- Insurance
- Registration
- License
- Certificate
- Contract
- Invoice
- Bill of Lading
- Delivery Receipt
- Photo
- Damage Report
- Inspection
- Other

## Architecture

### API Routes
- `GET /api/orders/[id]/documents` - Fetch documents for an order
- `POST /api/orders/[id]/documents` - Upload document for an order
- `GET /api/quotes/[id]/documents` - Fetch documents for a quote
- `POST /api/quotes/[id]/documents` - Upload document for a quote

### Components
- `OrderDocuments` - Document management for orders
- `QuoteDocuments` - Document management for quotes

### Database Tables
- `order_documents` - Stores order-related documents
- `quote_documents` - Stores quote-related documents

## Implementation Details

### File Storage
Files are stored in the `public/uploads/` directory with the following structure:
```
public/uploads/
├── orders/
│   └── {orderId}/
│       └── documents/
│           └── {uuid}.{extension}
└── quotes/
    └── {quoteId}/
        └── documents/
            └── {uuid}.{extension}
```

### Security Features
- File type validation (whitelist approach)
- File size limits (10MB maximum)
- Unique file naming using UUIDs
- Authentication required for all operations
- Proper error handling and user feedback

### User Experience
- Loading states during upload
- Progress indicators
- Toast notifications for success/error
- Intuitive drag & drop interface
- File preview for supported formats (PDF, images)

## Usage

### For Orders
1. Navigate to an order detail page
2. Scroll to the "Order Documents" section
3. Click "Add Document" button
4. Select a file (drag & drop or click to browse)
5. Enter a document name
6. Choose a document type from the dropdown
7. Click "Upload Document"

### For Quotes
1. Navigate to a quote detail page
2. Scroll to the "Quote Documents" section
3. Click "Add Document" button
4. Follow the same upload process as orders

### Document Management
- **View**: Click the external link icon to view PDFs and images in a new tab
- **Download**: Click the download icon to download any document
- **Information**: Each document shows file size, upload date, and uploader

## Technical Implementation

### API Response Format
```json
{
  "success": true,
  "documents": [
    {
      "id": "uuid",
      "name": "Document Name",
      "type": "INSURANCE",
      "url": "/uploads/orders/123/documents/uuid.pdf",
      "uploadedAt": "2025-01-20T10:30:00Z",
      "fileSize": 1024000,
      "mimeType": "application/pdf",
      "uploader": {
        "id": "1",
        "first_name": "John",
        "last_name": "Doe",
        "email": "john@example.com"
      }
    }
  ]
}
```

### Component Props
```typescript
interface OrderDocumentsProps {
  orderId: string
  showUploadButton?: boolean
  onUpload?: () => void
}
```

### File Validation
```typescript
const allowedTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/jpg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]

const maxFileSize = 10 * 1024 * 1024 // 10MB
```

## Error Handling

The system provides comprehensive error handling:

- **Invalid file type**: Shows toast with allowed file types
- **File too large**: Shows toast with size limit information
- **Upload failure**: Shows detailed error message
- **Network errors**: Graceful fallback with retry options
- **Missing fields**: Validates required fields before upload

## Performance Considerations

- Files are stored locally for fast access
- Unique file naming prevents conflicts
- Efficient database queries with proper indexing
- Lazy loading of document lists
- Optimized file size validation

## Future Enhancements

Potential improvements that could be added:

- Document versioning
- Document approval workflow
- Bulk upload functionality
- Document search and filtering
- Integration with cloud storage (AWS S3, Google Cloud Storage)
- Document encryption
- Automatic document type detection
- OCR for text extraction from images

## Testing

Run the test script to verify the system:
```bash
node test-document-upload.js
```

This will check:
- Required directories exist
- API routes are properly configured
- Components are created and integrated
- Page integrations are working

## Troubleshooting

### Common Issues

1. **Upload fails with "File type not allowed"**
   - Ensure file is one of: PDF, JPG, PNG, DOC, DOCX
   - Check file extension matches actual file type

2. **Upload fails with "File too large"**
   - Ensure file is under 10MB
   - Consider compressing images or splitting large documents

3. **Documents not showing**
   - Check browser console for errors
   - Verify API routes are accessible
   - Check database connection

4. **Permission denied errors**
   - Ensure upload directories have proper write permissions
   - Check user authentication status

### Debug Mode

Enable debug logging by checking browser console for detailed error messages during upload operations.
