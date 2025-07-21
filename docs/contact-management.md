# Contact Management Implementation

This document describes the comprehensive contact management system implemented for the carrier detail page.

## Overview

The contact management system provides a complete CRUD interface for managing carrier contacts with modern React patterns, TypeScript safety, and seamless API integration.

## Architecture

### Backend APIs

#### Endpoints
- `GET /api/admin/carriers/[id]/contacts` - List all contacts
- `POST /api/admin/carriers/[id]/contacts` - Create new contact
- `GET /api/admin/carriers/[id]/contacts/[contactId]` - Get specific contact
- `PATCH /api/admin/carriers/[id]/contacts/[contactId]` - Update contact
- `DELETE /api/admin/carriers/[id]/contacts/[contactId]` - Delete contact

#### Service Layer
- `lib/admin/carrier-contacts.ts` - Business logic and data access
- Comprehensive validation and error handling
- Mock data integration with future database support

### Frontend Components

#### Core Components
1. **ContactManagement** - Main container component
2. **ContactCard** - Individual contact display and editing
3. **useContacts** - Custom hook for state management

#### Features
- ✅ Real-time API integration
- ✅ Optimistic UI updates
- ✅ Form validation
- ✅ Loading states
- ✅ Error handling
- ✅ Search functionality
- ✅ Primary contact management
- ✅ Responsive design

## Usage Examples

### Basic Implementation

```tsx
import ContactManagement from '@/components/contacts/ContactManagement'

function CarrierDetail({ carrierId }: { carrierId: string }) {
  const handleMessageContact = (contact: Contact) => {
    // Open messaging modal
  }

  return (
    <ContactManagement 
      carrierId={carrierId}
      onMessageContact={handleMessageContact}
    />
  )
}
```

### Custom Hook Usage

```tsx
import { useContacts } from '@/hooks/useContacts'

function MyComponent({ carrierId }: { carrierId: string }) {
  const {
    contacts,
    loading,
    error,
    addContact,
    updateContact,
    deleteContact,
    loadContacts
  } = useContacts(carrierId)

  useEffect(() => {
    loadContacts()
  }, [loadContacts])

  const handleAddContact = async (data: ContactFormData) => {
    const success = await addContact(data)
    if (success) {
      console.log('Contact added successfully')
    }
  }

  return (
    <div>
      {contacts.map(contact => (
        <ContactCard key={contact.id} contact={contact} />
      ))}
    </div>
  )
}
```

### API Client Usage

```tsx
import { CarrierAPI } from '@/lib/api/carriers'

// Add new contact
const addNewContact = async () => {
  const contactData = {
    name: 'John Smith',
    email: 'john@carrier.com',
    phone: '(555) 123-4567',
    role: 'Primary Contact',
    isPrimary: true
  }

  try {
    const response = await CarrierAPI.addCarrierContact(carrierId, contactData)
    if (response.success) {
      console.log('Contact added:', response.contact)
    }
  } catch (error) {
    console.error('Failed to add contact:', error)
  }
}

// Update existing contact
const updateContact = async (contactId: string) => {
  const updates = {
    name: 'John Smith Updated',
    phone: '(555) 999-8888'
  }

  try {
    const response = await CarrierAPI.updateCarrierContact(carrierId, contactId, updates)
    if (response.success) {
      console.log('Contact updated:', response.contact)
    }
  } catch (error) {
    console.error('Failed to update contact:', error)
  }
}
```

## Features

### Contact Management
- **Add Contact**: Modal form with validation
- **Edit Contact**: Inline editing with save/cancel
- **Delete Contact**: Confirmation dialog for safety
- **Primary Contact**: Set/unset primary contact
- **Search**: Real-time contact search
- **Validation**: Email format, required fields

### User Experience
- **Loading States**: Spinners during API calls
- **Error Handling**: User-friendly error messages
- **Optimistic Updates**: Immediate UI feedback
- **Responsive Design**: Works on all screen sizes
- **Accessibility**: Proper ARIA labels and keyboard navigation

### Technical Features
- **TypeScript**: Full type safety
- **React Hooks**: Modern React patterns
- **API Integration**: RESTful API design
- **Error Boundaries**: Graceful error handling
- **Performance**: Optimized re-renders

## File Structure

```
├── app/api/admin/carriers/[id]/contacts/
│   ├── route.ts                           # List & Create contacts
│   └── [contactId]/route.ts              # Get, Update & Delete contact
├── lib/admin/
│   └── carrier-contacts.ts               # Service layer
├── hooks/
│   └── useContacts.ts                     # Contact management hook
├── components/contacts/
│   ├── ContactManagement.tsx             # Main component
│   └── ContactCard.tsx                   # Contact display/edit
├── types/
│   └── contacts.ts                       # TypeScript definitions
└── __tests__/
    └── contacts.test.ts                  # Test examples
```

## API Response Examples

### List Contacts
```json
{
  "success": true,
  "contacts": [
    {
      "id": "contact-001",
      "name": "John Smith",
      "title": "Primary Contact",
      "email": "john@carrier.com",
      "phone": "(555) 123-4567",
      "isPrimary": true,
      "type": "primary",
      "notes": "Main point of contact",
      "createdAt": "2025-01-21T10:00:00Z",
      "updatedAt": "2025-01-21T10:00:00Z"
    }
  ],
  "total": 1
}
```

### Create Contact
```json
{
  "success": true,
  "message": "Contact added successfully",
  "contact": {
    "id": "contact-002",
    "name": "Sarah Johnson",
    "title": "Dispatch",
    "email": "dispatch@carrier.com",
    "phone": "(555) 123-4568",
    "isPrimary": false,
    "type": "secondary"
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": "Invalid email format",
  "missing_fields": ["name", "email"]
}
```

## Best Practices

### Performance
- Use React.memo for ContactCard to prevent unnecessary re-renders
- Implement virtual scrolling for large contact lists
- Debounce search input to reduce API calls
- Cache contact data with proper invalidation

### User Experience
- Show loading states for all async operations
- Provide clear success/error feedback
- Implement optimistic updates for better perceived performance
- Use confirmation dialogs for destructive actions

### Accessibility
- Proper ARIA labels for all form inputs
- Keyboard navigation support
- Screen reader friendly announcements
- High contrast support

### Error Handling
- Network error recovery with retry options
- Validation error display with field-specific messages
- Graceful degradation when APIs are unavailable
- User-friendly error messages

## Future Enhancements

### Planned Features
- [ ] Bulk contact operations
- [ ] Contact import/export
- [ ] Contact history/audit log
- [ ] Contact role permissions
- [ ] Contact groups/categories
- [ ] Contact communication preferences
- [ ] Advanced search filters
- [ ] Contact deduplication

### Technical Improvements
- [ ] Real-time updates with WebSocket
- [ ] Offline support with sync
- [ ] Advanced caching strategies
- [ ] Performance monitoring
- [ ] A/B testing framework
- [ ] Integration testing suite

## Integration Points

### Messaging System
Contacts integrate with the messaging system to enable direct communication:

```tsx
const handleMessageContact = (contact: Contact) => {
  setSelectedContact(contact)
  setMessageModalOpen(true)
}
```

### Notification System
Contact updates can trigger notifications:

```tsx
const handleContactUpdate = async (contactId: string, data: ContactFormData) => {
  const success = await updateContact(contactId, data)
  if (success) {
    showNotification('Contact updated successfully', 'success')
  }
}
```

### Analytics Integration
Track contact management usage for insights:

```tsx
const handleContactAction = (action: string, contactId: string) => {
  analytics.track('contact_action', {
    action,
    contactId,
    carrierId,
    timestamp: new Date().toISOString()
  })
}
```

This implementation provides a solid foundation for comprehensive contact management with room for future enhancements and scalability.