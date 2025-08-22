# Zoho Books Integration Testing Guide

## Overview
This integration automatically creates and updates customer contacts in Zoho Books when users are created or updated in the Central Fleet system.

## Features Implemented

### 1. Database Schema Updates
- Added `zoho_contact_id` field to store Zoho Books contact ID
- Added `zoho_billing_address_id` field to store billing address ID from Zoho Books

### 2. User Registration Integration
- Automatically creates Zoho Books contact when new customer users register
- Stores Zoho contact ID in user record for future updates
- Gracefully handles Zoho API failures (user creation continues even if Zoho fails)

### 3. Profile Update Integration
- Updates Zoho Books contact when user updates:
  - Basic info (name, company, phone)
  - Billing address details
- Creates Zoho contact for existing users who don't have one yet
- Handles billing address creation and updates

### 4. API Service Features
- Token management with automatic refresh
- Comprehensive error handling
- Logging for debugging and monitoring
- Data validation and sanitization

## Testing Endpoints

### Test Zoho Books Connection
```bash
curl --location 'http://localhost:3000/api/test/zoho-books'
```

### Test Contact Creation
```bash
curl --location --request POST 'http://localhost:3000/api/test/zoho-books' \
--header 'Content-Type: application/json' \
--data-raw '{
    "action": "create_contact",
    "data": {
        "firstName": "Test",
        "lastName": "User",
        "email": "test@example.com",
        "company": "Test Company",
        "phone": "+1-555-123-4567",
        "billingAddress": {
            "fullName": "Test User",
            "address": "123 Test Street",
            "city": "Test City",
            "province": "ON",
            "postalCode": "M1M 1M1",
            "country": "Canada"
        }
    }
}'
```

### Test Contact Update
```bash
curl --location --request POST 'http://localhost:3000/api/test/zoho-books' \
--header 'Content-Type: application/json' \
--data-raw '{
    "action": "update_contact",
    "data": {
        "contactId": "ZOHO_CONTACT_ID_HERE",
        "firstName": "Updated",
        "lastName": "User",
        "email": "updated@example.com",
        "company": "Updated Company",
        "phone": "+1-555-987-6543",
        "billingAddress": {
            "fullName": "Updated User",
            "address": "456 Updated Street",
            "city": "Updated City",
            "province": "BC",
            "postalCode": "V1V 1V1",
            "country": "Canada"
        }
    }
}'
```

## Environment Variables Required

Add these to your `.env` file:

```env
# Zoho Books API Configuration
ZOHO_REFRESH_TOKEN=1000.dca781d43f5c38d072682ddf53eeed51.7fd13fc83842353f536a3c249e679d9c
ZOHO_CLIENT_ID=1000.EXSTBFYUIE440M8MSO64R98AZ39BIR
ZOHO_CLIENT_SECRET=f3233be2a5e10d0437bc289dc58f3faf2be6191c4c
```

## Integration Flow

### New User Registration
1. User fills out registration form
2. User record created in database
3. **NEW**: Zoho Books contact created automatically
4. Zoho contact ID stored in user record
5. Registration completes (even if Zoho fails)

### Billing Address Update
1. User updates billing address in profile
2. Database record updated
3. **NEW**: Zoho Books contact updated with new billing address
4. Billing address ID stored in user record
5. Update completes (even if Zoho fails)

### Profile Update
1. User updates basic info (name, company, phone)
2. Database record updated
3. **NEW**: Zoho Books contact updated with new information
4. Update completes (even if Zoho fails)

## Error Handling

The integration is designed to be resilient:
- If Zoho Books API is unavailable, user operations continue normally
- All Zoho errors are logged for debugging
- Failed Zoho operations don't prevent user registration/updates
- Automatic token refresh handles authentication

## Monitoring

Check server logs for these messages:
- `Creating Zoho Books contact for new user: [email]`
- `Successfully created Zoho Books contact: [contactId]`
- `Updating Zoho Books contact billing address: [contactId]`
- `Failed to create/update Zoho Books contact (continuing): [error]`

## Troubleshooting

### Common Issues

1. **Token expired**: The service automatically refreshes tokens
2. **Invalid credentials**: Check environment variables
3. **Network issues**: Operations continue, check logs for retry attempts
4. **Validation errors**: Ensure required fields are provided

### Debug Steps

1. Test connection: `GET /api/test/zoho-books`
2. Check server logs for error messages
3. Verify environment variables are set
4. Test with sample data using test endpoints