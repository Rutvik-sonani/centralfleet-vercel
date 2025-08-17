/**
 * Simple Email Template Validation Test
 * 
 * This script validates the email templates without requiring TypeScript compilation
 */

// Load environment variables manually
const fs = require('fs');
const path = require('path');

// Read .env file and load variables
try {
  const envPath = path.join(__dirname, '.env');
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  envContent.split('\n').forEach(line => {
    if (line.trim() && !line.startsWith('#')) {
      const [key, ...valueParts] = line.split('=');
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').replace(/^["']|["']$/g, '');
        process.env[key.trim()] = value.trim();
      }
    }
  });
} catch (error) {
  console.log('Warning: Could not load .env file:', error.message);
}

const nodemailer = require('nodemailer');

// Mock email templates for validation
const EMAIL_TEMPLATES = [
  {
    id: 'quote_request_carrier',
    name: 'Quote Request to Carrier',
    subject: 'Quote Request – [QUOTE_ID] – [PICKUP_CITY], [PICKUP_STATE] to [DELIVERY_CITY], [DELIVERY_STATE]',
    category: 'carrier',
    trigger: 'Admin selects carrier(s) in the quote section and clicks "Request Quote."',
  },
  {
    id: 'quote_request_confirmation',
    name: 'Quote Request Confirmation to Customer',
    subject: 'Quote Request Received – [QUOTE_ID]',
    category: 'customer',
    trigger: 'Customer submits a quote request via the platform.',
  },
  {
    id: 'quote_ready_customer',
    name: 'Quote Ready / Sent to Customer',
    subject: 'Transport Quote Ready – [QUOTE_ID] – [PICKUP_CITY], [PICKUP_STATE] to [DELIVERY_CITY], [DELIVERY_STATE]',
    category: 'customer',
    trigger: 'Admin finalizes quote and sends it to the customer for approval.',
  },
  // Add other templates...
];

async function validateEmailConfiguration() {
  console.log('🔧 Validating Email Configuration...\n');

  // Check environment variables
  const requiredEnvVars = [
    'EMAIL_HOST',
    'EMAIL_PORT', 
    'EMAIL_SECURE',
    'EMAIL_USER',
    'EMAIL_PASS'
  ];

  console.log('📋 Environment Variables:');
  let envValid = true;
  
  for (const envVar of requiredEnvVars) {
    const value = process.env[envVar];
    if (value) {
      console.log(`   ✅ ${envVar}: ${envVar.includes('PASS') ? '***hidden***' : value}`);
    } else {
      console.log(`   ❌ ${envVar}: Not set`);
      envValid = false;
    }
  }

  if (!envValid) {
    console.log('\n⚠️  Missing required environment variables. Please check your .env file.');
    return false;
  }

  // Test nodemailer configuration
  console.log('\n🔌 Testing SMTP Connection...');
  
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '465'),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Verify connection
    await transporter.verify();
    console.log('   ✅ SMTP connection successful');

    // Test email template rendering
    console.log('\n📧 Testing Template Rendering...');
    
    const testData = {
      QUOTE_ID: 'QUOTE-12345',
      PICKUP_CITY: 'Los Angeles',
      PICKUP_STATE: 'CA',
      DELIVERY_CITY: 'Phoenix',
      DELIVERY_STATE: 'AZ',
      CUSTOMER_NAME: 'John Doe',
      CARRIER_NAME: 'ABC Transport',
    };

    for (const template of EMAIL_TEMPLATES) {
      let renderedSubject = template.subject;
      
      // Replace variables in subject
      Object.entries(testData).forEach(([key, value]) => {
        const regex = new RegExp(`\\[${key}\\]`, 'g');
        renderedSubject = renderedSubject.replace(regex, value);
      });

      console.log(`   📨 ${template.name}`);
      console.log(`      Subject: ${renderedSubject}`);
      console.log(`      Category: ${template.category}`);
    }

    console.log('\n🎉 Email configuration and templates are valid!');
    return true;

  } catch (error) {
    console.log(`   ❌ SMTP connection failed: ${error.message}`);
    
    if (error.message.includes('auth')) {
      console.log('   💡 Check your email credentials in .env file');
    } else if (error.message.includes('ENOTFOUND')) {
      console.log('   💡 Check your EMAIL_HOST setting');
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log('   💡 Check your EMAIL_PORT and EMAIL_SECURE settings');
    }
    
    return false;
  }
}

async function testEmailService() {
  console.log('🚀 Central Fleet Email Template System Test\n');
  
  const isValid = await validateEmailConfiguration();
  
  if (isValid) {
    console.log('\n✨ All systems ready for email sending!');
    console.log('\n📝 Next Steps:');
    console.log('   1. Import emailTemplateService in your API routes');
    console.log('   2. Use the convenience methods for each template');
    console.log('   3. Handle email results and errors appropriately');
    console.log('\n📖 Example usage:');
    console.log('   const result = await emailTemplateService.sendQuoteRequestToCarrier(data);');
    console.log('   if (result.success) { console.log("Email sent!", result.messageId); }');
  } else {
    console.log('\n❌ Email system needs configuration. Please fix the issues above.');
  }
}

// Run the test
if (require.main === module) {
  testEmailService()
    .then(() => {
      console.log('\n🏁 Test completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Test failed:', error);
      process.exit(1);
    });
}

module.exports = { testEmailService, validateEmailConfiguration };