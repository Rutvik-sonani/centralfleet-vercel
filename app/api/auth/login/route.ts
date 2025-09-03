import { NextRequest, NextResponse } from 'next/server'
import { authenticateUser } from '@/lib/auth'
import { SignJWT } from 'jose'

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
      role: user.role
    }

    // Generate JWT token using jose library
    const secret = new TextEncoder().encode(JWT_SECRET);
    const token = await new SignJWT({ 
      userId: user.id,
      role: user.role,
      email: user.email
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(secret)

    console.log("Generated Token:======>" ,token);

    // Set the token as an HTTP-only cookie
    const response = NextResponse.json({
      success: true,
      user: userResponse,
      token
    })

    // Clear any existing auth cookie before setting the new one
    response.cookies.delete('auth-token');

    // Set secure HTTP-only cookie with proper configuration
    const cookieOptions = {
      httpOnly: true,
      secure: IS_PRODUCTION, // Only secure in production (HTTPS required)
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      ...(COOKIE_DOMAIN && { domain: COOKIE_DOMAIN })
    };
    
    response.cookies.set('auth-token', token, cookieOptions);
    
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