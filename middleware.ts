import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Check if the route is an admin route
  if (pathname.startsWith('/admin')) {
    // Get the auth token from cookies
    const authToken = request.cookies.get('auth-token')
    
    // If no authentication token, redirect to login
    if (!authToken) {
      console.log('Middleware: No auth token found, redirecting to login')
      return NextResponse.redirect(new URL('/login', request.url))
    }
    
    // For admin routes, we'll let the client-side component handle role checking
    // This middleware just ensures the user is authenticated
    console.log('Middleware: User authenticated, allowing access to admin route')
    return NextResponse.next()
  }
  
  // For non-admin routes, continue normally
  return NextResponse.next()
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
