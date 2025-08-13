-- Add notification preferences to users table
-- Run this manually or use: npx prisma db push

-- Add the notification_preferences column
ALTER TABLE users ADD COLUMN notification_preferences JSONB;

-- Set default notification preferences for existing users
UPDATE users 
SET notification_preferences = jsonb_build_object(
  'emailQuoteUpdates', true,
  'emailOrderUpdates', true,
  'emailInvoiceNotices', true,
  'emailQuoteExpiration', true,
  'smsCriticalUpdates', true,
  'smsQuoteExpiration', true,
  'smsPaymentOverdue', true,
  'smsEmergency', true
)
WHERE notification_preferences IS NULL;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_users_notification_preferences ON users USING GIN (notification_preferences);

-- Verify the migration
SELECT 
  id, 
  email, 
  notification_preferences 
FROM users 
LIMIT 5;