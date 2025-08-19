import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

// Environment validation - use the JWT_SECRET from .env
const JWT_SECRET = process.env.JWT_SECRET || "q8Yh*2L$kPz!9xT@7rW#dM3^bJ6fH&uSgA";
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required in middleware');
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const timestamp = new Date().toISOString();
  
  // Security headers for all requests
  const response = NextResponse.next();
  
  // Add security headers
  if (IS_PRODUCTION) {
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('X-XSS-Protection', '1; mode=block');
  }
  
  // Check if the route is an admin route
  if (pathname.startsWith('/admin')) {
    // Get the auth token from cookies
    const authToken = request.cookies.get('auth-token');

    console.log("authToken:  ================>", authToken)
    
    // If no authentication token, redirect to login
    if (!authToken || !authToken.value) {
      console.log(`Middleware: No auth token found for ${pathname} at ${timestamp}, redirecting to login`);
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    // Validate JWT token using Edge Runtime compatible jose library
    try {
      console.log(authToken, "xxxxxxxxxxxxxxxxxxxxxxxxxx");

      // Convert JWT_SECRET to Uint8Array for jose
      const secret = new TextEncoder().encode(JWT_SECRET);
      
      // Verify the JWT token
      const { payload } = await jwtVerify(authToken.value, secret);
      console.log("decoded =====>", payload);
      
      if (!payload.userId) {
        console.warn(`Middleware: Invalid token structure for ${pathname} at ${timestamp}`);
        return NextResponse.redirect(new URL('/login', request.url));
      }
      
      console.log(`Middleware: Valid authentication for admin route ${pathname} at ${timestamp}`);
      return response;
    } catch (error) {
      console.error(`Middleware: Token validation failed for ${pathname}:`, {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp
      });
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }
  
  // For non-admin routes, continue with security headers
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
