#!/usr/bin/env node

/**
 * Direct Email Test Script
 * Tests email sending directly without database operations
 */

const fs = require('fs');
const path = require('path');

// Load environment variables manually
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envFile = fs.readFileSync(envPath, 'utf8');
  const envVars = envFile.split('\n').filter(line => line.includes('='));
  
  envVars.forEach(line => {
    const [key, ...values] = line.split('=');
    if (key && values.length > 0) {
      process.env[key.trim()] = values.join('=').trim().replace(/^["']|["']$/g, '');
    }
  });
}

console.log('🧪 Direct Email Test');
console.log('==================');

console.log('\n📧 Environment Check:');
console.log('EMAIL_HOST:', process.env.EMAIL_HOST);
console.log('EMAIL_USER:', process.env.EMAIL_USER);
console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '***set***' : 'Not set');
console.log('NODE_ENV:', process.env.NODE_ENV);

async function testDirectEmail() {
  try {
    // Import the service after env vars are set
    const { EmailTemplateService } = await import('./lib/services/email-template-service.ts');
    
    console.log('\n✅ EmailTemplateService imported successfully');
    
    const emailService = new EmailTemplateService();
    
    console.log('\n📤 Testing quote confirmation email...');
    
    const result = await emailService.sendQuoteConfirmationToCustomer({
      customerEmail: 'test@example.com', // Change this to your email to test
      customerName: 'Test Customer',
      quoteId: 'TEST-123',
      pickupLocation: 'New York, NY',
      deliveryLocation: 'Los Angeles, CA',
      vehicleDetails: '2020 Tesla Model 3',
      customerPortalLink: 'https://example.com/dashboard',
    });
    
    console.log('\n📋 Email Result:', result);
    
    if (result.success) {
      console.log('\n✅ Email sent successfully!');
      console.log('Message ID:', result.messageId);
      console.log('Check your email inbox (including spam folder)');
    } else {
      console.log('\n❌ Email failed to send');
      console.log('Error:', result.error);
    }
    
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    if (error.message) {
      console.error('Error message:', error.message);
    }
    if (error.stack) {
      console.error('Error stack:', error.stack);
    }
  }
}

// Run the test
testDirectEmail().catch(console.error);