# Missed Pickup Date Notifications System

## Overview

This system automatically sends email notifications to carriers when they miss their estimated pickup dates. It runs as a daily cron job to identify and notify carriers about overdue pickups.

## How It Works

### 1. Detection Criteria

The system identifies orders that meet ALL of the following criteria:
- **Order Status**: `CONFIRMED` (not yet picked up)
- **Estimated Pickup Date**: Has passed (before today)
- **Actual Pickup Date**: `null` (not actually picked up yet)
- **Carrier Email**: Available and valid
- **Email Notifications**: Enabled (`emailCarrierOnStatusChange = true`)

### 2. Email Template

The system sends a professional, urgent email template that includes:
- Clear "MISSED PICKUP DATE" warning
- Days overdue calculation
- Order details (ID, vehicle, locations, dates)
- Required actions for the carrier
- Contact information for dispatch team
- Link to view order details

### 3. Priority System

- **Normal Priority**: Orders 1-3 days overdue
- **High Priority**: Orders more than 3 days overdue

## Implementation

### Files Created/Modified

1. **`lib/services/missed-pickup-service.ts`** - Core service logic
2. **`lib/services/email-template-service.ts`** - Added missed pickup email template
3. **`lib/services/email-queue-service.ts`** - Added template routing
4. **`app/api/cron/missed-pickup-notifications/route.ts`** - API endpoint for cron job
5. **`scripts/setup-cron-jobs.sh`** - Cron job setup script

### Database Schema

The system uses the existing `Order` table with these key fields:
```sql
- status: OrderStatus (CONFIRMED)
- estimatedPickupDate: DateTime
- actualPickupDate: DateTime (null for missed pickups)
- carrierEmail: String
- carrierName: String
- emailCarrierOnStatusChange: Boolean
```

## Setup Instructions

### 1. Environment Variables

Ensure these environment variables are set:
```bash
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
# Add CRON_SECRET for API security (optional)
CRON_SECRET=your-secure-random-string
```

### 2. Cron Job Setup

#### Option A: Using the Setup Script
```bash
# Edit the script with your configuration
nano scripts/setup-cron-jobs.sh

# Make it executable and run
chmod +x scripts/setup-cron-jobs.sh
./scripts/setup-cron-jobs.sh
```

#### Option B: Manual Setup
```bash
# Add to crontab
crontab -e

# Add this line (runs daily at 9:00 AM):
0 9 * * * curl -X POST https://yourdomain.com/api/cron/missed-pickup-notifications >> /var/log/central-fleet-cron.log 2>&1
```

### 3. Testing

#### Manual Testing
```bash
# Test the endpoint directly
curl -X POST https://yourdomain.com/api/cron/missed-pickup-notifications

# Or use GET for testing
curl https://yourdomain.com/api/cron/missed-pickup-notifications
```

#### Test with Sample Data
```sql
-- Create a test order with missed pickup date
INSERT INTO orders (
  order_id, quote_id, user_id, status, 
  carrier_name, carrier_email, 
  estimated_pickup_date, 
  email_carrier_on_status_change
) VALUES (
  'TEST-001', 1, 1, 'CONFIRMED',
  'Test Carrier', 'test@carrier.com',
  '2024-01-01', -- Past date
  true
);
```

## API Endpoints

### POST `/api/cron/missed-pickup-notifications`
- **Purpose**: Main cron job endpoint
- **Method**: POST
- **Authentication**: Optional (add CRON_SECRET header)
- **Response**: JSON with processing results

### GET `/api/cron/missed-pickup-notifications`
- **Purpose**: Testing and health checks
- **Method**: GET
- **Response**: Same as POST, but for testing

## Email Template Variables

The missed pickup email template uses these variables:
- `[CARRIER_NAME]` - Carrier's name
- `[ORDER_ID]` - Order ID
- `[VEHICLE_DETAILS]` - Vehicle information
- `[PICKUP_LOCATION]` - Pickup city/state
- `[DELIVERY_LOCATION]` - Delivery city/state
- `[ESTIMATED_PICKUP_DATE]` - Original pickup date
- `[DAYS_OVERDUE]` - Number of days overdue
- `[CARRIER_ORDER_LINK]` - Link to order details

## Monitoring and Logs

### Log Locations
- **Cron Logs**: `/var/log/central-fleet-cron.log`
- **Application Logs**: Check your Next.js application logs
- **Email Logs**: Check email queue service logs

### Monitoring Metrics
- **Processed Orders**: Total orders checked
- **Emails Sent**: Successful notifications sent
- **Skipped**: Orders skipped (duplicate emails, invalid emails)
- **Errors**: Failed email sends with error details

### Health Checks
```bash
# Check if cron job is running
crontab -l

# Check recent logs
tail -f /var/log/central-fleet-cron.log

# Test the endpoint
curl -X GET https://yourdomain.com/api/cron/missed-pickup-notifications
```

## Customization

### 1. Change Notification Timing
Edit the cron schedule in `scripts/setup-cron-jobs.sh`:
```bash
# Run at 8:00 AM instead of 9:00 AM
0 8 * * * curl -X POST ...

# Run twice daily (9 AM and 5 PM)
0 9,17 * * * curl -X POST ...
```

### 2. Modify Email Template
Edit the template in `lib/services/email-template-service.ts`:
- Update HTML content
- Change styling
- Modify contact information
- Add company branding

### 3. Adjust Detection Logic
Modify `findMissedPickupOrders()` in `lib/services/missed-pickup-service.ts`:
- Change status requirements
- Add additional filters
- Modify date calculations

## Security Considerations

### 1. API Protection
Add authentication to the cron endpoint:
```typescript
// In route.ts
const authHeader = request.headers.get('authorization')
if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

### 2. Rate Limiting
Consider adding rate limiting to prevent abuse:
```typescript
// Add rate limiting middleware
```

### 3. Email Validation
The system validates carrier emails before sending:
- Checks for valid email format
- Skips orders with invalid emails
- Logs skipped orders

## Troubleshooting

### Common Issues

1. **No emails being sent**
   - Check if orders meet the criteria
   - Verify carrier email addresses
   - Check email service configuration

2. **Cron job not running**
   - Verify crontab entry: `crontab -l`
   - Check cron service: `systemctl status cron`
   - Review logs: `tail -f /var/log/central-fleet-cron.log`

3. **Email delivery issues**
   - Check email service logs
   - Verify SMTP configuration
   - Test with manual email send

### Debug Commands
```bash
# Test the service directly
node -e "
const { scheduleMissedPickupNotifications } = require('./lib/services/missed-pickup-service');
scheduleMissedPickupNotifications().then(console.log);
"

# Check database for missed pickups
psql -d your_database -c "
SELECT order_id, carrier_name, carrier_email, estimated_pickup_date 
FROM orders 
WHERE status = 'CONFIRMED' 
AND estimated_pickup_date < CURRENT_DATE 
AND actual_pickup_date IS NULL;
"
```

## Future Enhancements

1. **Escalation System**: Send follow-up emails for severely overdue orders
2. **Admin Notifications**: Notify admins of missed pickups
3. **Carrier Performance Tracking**: Track carrier reliability metrics
4. **Custom Templates**: Allow per-carrier email templates
5. **SMS Notifications**: Add SMS alerts for urgent cases
6. **Dashboard Integration**: Add missed pickup metrics to admin dashboard

## Support

For issues or questions about the missed pickup notification system:
1. Check the logs first
2. Test the API endpoint manually
3. Verify database data meets criteria
4. Contact the development team with specific error messages
