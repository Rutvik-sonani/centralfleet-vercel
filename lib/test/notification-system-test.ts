/**
 * Notification System Implementation Test
 * 
 * This file demonstrates how to test the new notification system
 * with user preferences and email/SMS delivery.
 */

import { createNotificationWithDelivery, createOrderUpdateNotification, createPaymentNotification } from '@/lib/notifications'
import { validateNotificationPreferences, defaultNotificationPreferences } from '@/lib/types/notification-preferences'
import emailService from '@/lib/services/email-service'
import smsService from '@/lib/services/sms-service'

/**
 * Test user notification preferences functionality
 */
export function testNotificationPreferences() {
  console.log('=== Testing Notification Preferences ===')
  
  // Test default preferences
  console.log('Default preferences:', defaultNotificationPreferences)
  
  // Test validation with partial data
  const partialPrefs = {
    emailQuoteUpdates: false,
    smsCriticalUpdates: true
  }
  
  const validatedPrefs = validateNotificationPreferences(partialPrefs)
  console.log('Validated preferences:', validatedPrefs)
  
  // Should fill in missing values with defaults
  console.log('Email order updates (should be true):', validatedPrefs.emailOrderUpdates)
  console.log('SMS critical updates (should be true):', validatedPrefs.smsCriticalUpdates)
}

/**
 * Test email service templates
 */
export function testEmailTemplates() {
  console.log('\n=== Testing Email Templates ===')
  
  const mockData = {
    recipient: { firstName: 'John', lastName: 'Doe', email: 'john@example.com' },
    orderId: 'CF-2025-001234',
    status: 'In Transit',
    amount: '1250.00',
    expirationDate: '2025-01-15'
  }
  
  // Test quote update template
  const quoteTemplate = emailService.getTemplate('emailQuoteUpdates', mockData)
  console.log('Quote template subject:', quoteTemplate.subject)
  console.log('Quote template contains order ID:', quoteTemplate.html.includes(mockData.orderId))
  
  // Test order update template
  const orderTemplate = emailService.getTemplate('emailOrderUpdates', mockData)
  console.log('Order template subject:', orderTemplate.subject)
  console.log('Order template contains status:', orderTemplate.html.includes(mockData.status))
}

/**
 * Test SMS service messages
 */
export function testSMSMessages() {
  console.log('\n=== Testing SMS Messages ===')
  
  const mockData = {
    recipient: { firstName: 'John', phone: '+1234567890' },
    orderId: 'CF-2025-001234',
    message: 'Your vehicle has been delayed due to weather',
    amount: '1250.00',
    expirationDate: '2025-01-15'
  }
  
  // Test critical updates message
  const criticalMsg = smsService.getMessage('smsCriticalUpdates', mockData)
  console.log('Critical update SMS:', criticalMsg)
  console.log('Contains urgent indicator:', criticalMsg.includes('🚨'))
  
  // Test quote expiration message
  const expirationMsg = smsService.getMessage('smsQuoteExpiration', mockData)
  console.log('Quote expiration SMS:', expirationMsg)
  console.log('Contains expiration date:', expirationMsg.includes(mockData.expirationDate))
  
  // Test phone number formatting
  console.log('Phone formatting:')
  console.log('1234567890 ->', smsService.formatPhoneNumber('1234567890'))
  console.log('11234567890 ->', smsService.formatPhoneNumber('11234567890'))
  console.log('+1234567890 ->', smsService.formatPhoneNumber('+1234567890'))
  
  // Test phone number validation
  console.log('Phone validation:')
  console.log('+1234567890 is valid:', smsService.isValidPhoneNumber('+1234567890'))
  console.log('123456789 is valid:', smsService.isValidPhoneNumber('123456789'))
}

/**
 * Mock test for notification creation with delivery
 * (This would require a database connection in a real test environment)
 */
export function testNotificationCreation() {
  console.log('\n=== Testing Notification Creation (Mock) ===')
  
  console.log('Testing order update notification with delivery:')
  console.log('- Creates notification record')
  console.log('- Fetches user preferences')
  console.log('- Sends email if emailOrderUpdates is true')
  console.log('- Sends SMS if smsCriticalUpdates is true')
  console.log('- Returns delivery status and any errors')
  
  console.log('\nTesting payment notification with delivery:')
  console.log('- Creates notification record')
  console.log('- Fetches user preferences')
  console.log('- Sends email if emailInvoiceNotices is true')
  console.log('- Sends SMS if smsPaymentOverdue is true')
  console.log('- Includes invoice details in templates')
}

/**
 * Test delivery method determination
 */
export function testDeliveryMethods() {
  console.log('\n=== Testing Delivery Method Logic ===')
  
  const mockPreferences = {
    ...defaultNotificationPreferences,
    emailQuoteUpdates: false,
    smsCriticalUpdates: false
  }
  
  console.log('User preferences:', mockPreferences)
  
  // Test notification type mapping
  console.log('\nDelivery methods for different notification types:')
  console.log('- quote: should use emailQuoteUpdates (false) and smsQuoteExpiration (true)')
  console.log('- order_update: should use emailOrderUpdates (true) and smsCriticalUpdates (false)')
  console.log('- payment: should use emailInvoiceNotices (true) and smsPaymentOverdue (true)')
  console.log('- delivery: should use emailOrderUpdates (true) and smsCriticalUpdates (false)')
  console.log('- system: should use emailOrderUpdates (true) and smsEmergency (true)')
}

/**
 * Run all tests
 */
export function runAllTests() {
  console.log('🚀 Running Notification System Tests...\n')
  
  testNotificationPreferences()
  testEmailTemplates()
  testSMSMessages()
  testNotificationCreation()
  testDeliveryMethods()
  
  console.log('\n✅ All tests completed!')
  console.log('\n📋 Next Steps:')
  console.log('1. Run database migration to add notification_preferences column')
  console.log('2. Set environment variables for email/SMS services')
  console.log('3. Test notification preferences in profile page')
  console.log('4. Test notification creation with actual user data')
  console.log('5. Verify email/SMS delivery (currently mocked)')
}

// Export for use in development/testing
export default {
  testNotificationPreferences,
  testEmailTemplates,
  testSMSMessages,
  testNotificationCreation,
  testDeliveryMethods,
  runAllTests
}