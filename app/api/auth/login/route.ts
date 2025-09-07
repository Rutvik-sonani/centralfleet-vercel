import { NextRequest, NextResponse } from 'next/server'
import { authenticateUser, setAuthCookie } from '@/lib/auth'

// Environment validation - use the JWT_SECRET from .env
const JWT_SECRET = process.env.JWT_SECRET || "q8Yh*2L$kPz!9xT@7rW#dM3^bJ6fH&uSgA";
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required for authentication');
}

const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN || undefined;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const user = await authenticateUser(email, password)

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const userResponse = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      company: user.company,
      role: user.role,
      organizationRole: user.organizationRole,
      organizationId: user.organizationId,
      organizationName: user.organizationName
    }

    // Use the new setAuthCookie function which includes organization context
    await setAuthCookie({
      id: parseInt(user.id),
      email: user.email,
      role: user.role,
      organizationRole: user.organizationRole,
      organizationId: parseInt(user.organizationId),
      organizationName: user.organizationName
    })

    // Create response
    const response = NextResponse.json({
      success: true,
      user: userResponse
    })
    
    // Log successful authentication (without sensitive data)
    console.log(`Authentication successful for user: ${user.email} at ${new Date().toISOString()}`)

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}