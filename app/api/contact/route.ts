import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Input validation schema
interface ContactFormData {
  name: string
  email: string
  phone?: string
  subject: string
  message: string
}

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Sanitize input data
function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '')
}

// Validate required fields
function validateContactData(data: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  // Required field validation
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.push('Name is required')
  }

  if (!data.email || typeof data.email !== 'string' || data.email.trim().length === 0) {
    errors.push('Email is required')
  } else if (!emailRegex.test(data.email.trim())) {
    errors.push('Please provide a valid email address')
  }

  if (!data.subject || typeof data.subject !== 'string' || data.subject.trim().length === 0) {
    errors.push('Subject is required')
  }

  if (!data.message || typeof data.message !== 'string' || data.message.trim().length === 0) {
    errors.push('Message is required')
  }

  // Optional phone validation
  if (data.phone && typeof data.phone === 'string' && data.phone.trim().length > 0) {
    const phoneRegex = /^[\+]?[(]?[\d\s\-\(\)]{10,}$/
    if (!phoneRegex.test(data.phone.trim())) {
      errors.push('Please provide a valid phone number')
    }
  }

  // Length validations
  if (data.name && data.name.length > 255) {
    errors.push('Name must be less than 255 characters')
  }
  if (data.email && data.email.length > 255) {
    errors.push('Email must be less than 255 characters')
  }
  if (data.subject && data.subject.length > 255) {
    errors.push('Subject must be less than 255 characters')
  }
  if (data.message && data.message.length > 5000) {
    errors.push('Message must be less than 5000 characters')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

// Send email notification (placeholder function)
async function sendEmailNotification(contactData: ContactFormData): Promise<void> {
  // TODO: Implement email notification using your preferred email service
  // This could be SendGrid, AWS SES, Nodemailer, etc.
  console.log('Email notification would be sent for contact form submission:', {
    name: contactData.name,
    email: contactData.email,
    subject: contactData.subject
  })
  
  // Example implementation would be:
  // await emailService.send({
  //   to: 'admin@centralfleet.ca',
  //   subject: `New Contact Form Submission: ${contactData.subject}`,
  //   html: `
  //     <h3>New Contact Form Submission</h3>
  //     <p><strong>Name:</strong> ${contactData.name}</p>
  //     <p><strong>Email:</strong> ${contactData.email}</p>
  //     <p><strong>Phone:</strong> ${contactData.phone || 'Not provided'}</p>
  //     <p><strong>Subject:</strong> ${contactData.subject}</p>
  //     <p><strong>Message:</strong><br>${contactData.message.replace(/\n/g, '<br>')}</p>
  //   `
  // })
}

export async function POST(request: NextRequest) {
  try {
    console.log('Contact form submission received at:', new Date().toISOString())
    
    // Parse request body
    const rawData = await request.json()
    
    // Validate input data
    const validation = validateContactData(rawData)
    if (!validation.isValid) {
      console.log('Contact form validation failed:', validation.errors)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation failed', 
          errors: validation.errors 
        },
        { status: 400 }
      )
    }

    // Sanitize input data
    const contactData: ContactFormData = {
      name: sanitizeInput(rawData.name),
      email: sanitizeInput(rawData.email.toLowerCase()),
      phone: rawData.phone ? sanitizeInput(rawData.phone) : null,
      subject: sanitizeInput(rawData.subject),
      message: sanitizeInput(rawData.message)
    }

    console.log('Processing contact form submission from:', contactData.email)

    // Insert into database using Prisma
    const contactMessage = await prisma.contactMessage.create({
      data: {
        name: contactData.name,
        email: contactData.email,
        phone: contactData.phone,
        subject: contactData.subject,
        message: contactData.message
      },
      select: {
        id: true,
        createdAt: true
      }
    })

    console.log('Contact message saved to database with ID:', contactMessage.id)

    // Send email notification (async, don't wait for it)
    sendEmailNotification(contactData).catch(error => {
      console.error('Failed to send email notification:', error)
      // Don't fail the request if email fails
    })

    return NextResponse.json({
      success: true,
      message: 'Thank you for contacting us. We\'ll get back to you soon.',
      data: {
        id: contactMessage.id,
        submittedAt: contactMessage.createdAt
      }
    })

  } catch (error) {
    console.error('Contact form submission error:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString()
    })

    // Don't expose internal error details to client
    return NextResponse.json(
      { 
        success: false, 
        error: 'An error occurred while processing your request. Please try again later.' 
      },
      { status: 500 }
    )
  }
}

// Handle unsupported methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to submit contact form.' },
    { status: 405 }
  )
}