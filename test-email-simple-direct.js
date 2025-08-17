#!/usr/bin/env node

/**
 * Simple Email Test using Nodemailer directly
 */

const nodemailer = require('nodemailer');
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

console.log('🧪 Simple Email Test with Nodemailer');
console.log('===================================');

console.log('\n📧 Environment Check:');
console.log('EMAIL_HOST:', process.env.EMAIL_HOST);
console.log('EMAIL_PORT:', process.env.EMAIL_PORT);
console.log('EMAIL_SECURE:', process.env.EMAIL_SECURE);
console.log('EMAIL_USER:', process.env.EMAIL_USER);
console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '***set***' : 'Not set');

async function testEmail() {
  try {
    console.log('\n📤 Creating transporter...');
    
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '465'),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      logger: true,
      debug: true
    });

    console.log('✅ Transporter created');

    console.log('\n🔍 Verifying connection...');
    await transporter.verify();
    console.log('✅ Connection verified');

    console.log('\n📧 Sending test email...');
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || `"Central Fleet" <${process.env.EMAIL_USER}>`,
      to: 'aixusecases@gmail.com', // Send to same email for testing
      subject: '🧪 Test Email from Central Fleet - Quote Confirmation',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Hello Test Customer,</h2>
          
          <p>Thank you for your quote request! This is a test email to verify our email integration is working.</p>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #333;">Quote Details</h3>
            <p><strong>Quote ID:</strong> TEST-123</p>
            <p><strong>Vehicle:</strong> 2020 Tesla Model 3</p>
            <p><strong>Route:</strong> New York, NY → Los Angeles, CA</p>
          </div>
          
          <p>If you received this email, the integration is working correctly!</p>
          
          <p>Best regards,<br>
          <strong>Central Fleet Team</strong></p>
        </div>
      `,
      text: `Hello Test Customer,

Thank you for your quote request! This is a test email to verify our email integration is working.

Quote Details:
- Quote ID: TEST-123
- Vehicle: 2020 Tesla Model 3
- Route: New York, NY → Los Angeles, CA

If you received this email, the integration is working correctly!

Best regards,
Central Fleet Team`
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log('\n✅ Email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Response:', info.response);
    console.log('\n📧 Check your email inbox (and spam folder)');
    
  } catch (error) {
    console.error('\n❌ Email test failed:', error);
    
    if (error.code) {
      console.error('Error code:', error.code);
    }
    
    if (error.response) {
      console.error('SMTP response:', error.response);
    }
    
    // Common Gmail issues
    if (error.message.includes('Invalid login')) {
      console.error('\n💡 Possible solutions:');
      console.error('1. Make sure you\'re using an App Password, not your regular Gmail password');
      console.error('2. Enable 2-factor authentication and generate an App Password');
      console.error('3. Check if "Less secure app access" is enabled (not recommended)');
    }
  }
}

// Run the test
testEmail().catch(console.error);