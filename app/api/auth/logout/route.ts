import { NextRequest, NextResponse } from 'next/server'

// Environment configuration
const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN || undefined;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export async function POST(request: NextRequest) {
  try {
    const response = NextResponse.json({
      success: true,
      message: 'Logged out successfully'
    })

    // Clear authentication cookie with same configuration as login
    const cookieOptions = {
      httpOnly: true,
      secure: IS_PRODUCTION,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 0, // This will expire the cookie immediately
      ...(COOKIE_DOMAIN && { domain: COOKIE_DOMAIN })
    };
    
    response.cookies.set('auth-token', '', cookieOptions);
    
    console.log(`User logged out successfully at ${new Date().toISOString()}`)

    return response
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Support GET for manual token clearing (useful for troubleshooting)
export async function GET() {
  try {
    const response = NextResponse.json({ 
      success: true, 
      message: 'Auth token cleared - please login again to get updated token structure' 
    })
    
    // Clear authentication cookie
    const cookieOptions = {
      httpOnly: true,
      secure: IS_PRODUCTION,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 0,
      ...(COOKIE_DOMAIN && { domain: COOKIE_DOMAIN })
    };
    
    response.cookies.set('auth-token', '', cookieOptions);
    
    console.log(`Auth token manually cleared at ${new Date().toISOString()}`)
    
    return response
  } catch (error) {
    console.error('Token clear error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}