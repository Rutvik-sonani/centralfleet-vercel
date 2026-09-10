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

  // Exact marketing homepage from handoff (same UI as localhost:4173)
  if (pathname === '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/home.html'
    return NextResponse.rewrite(url)
  }
  
  // Security headers for all requests
  const response = NextResponse.next();
  
  // Add security headers
  if (IS_PRODUCTION) {
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('X-XSS-Protection', '1; mode=block');
  }
  
  // Routes that don't require authentication
  const publicRoutes = ['/login', '/register', '/', '/home.html'];
  const isPublicRoute = publicRoutes.includes(pathname) || 
    pathname.startsWith('/carrier-quote/') || 
    pathname.startsWith('/customer-quote/') ||
    pathname.startsWith('/carrier/update-dates/') ||
    pathname.startsWith('/carrier/confirm-pickup/') ||
    pathname.startsWith('/styles/') ||
    pathname.startsWith('/scripts/') ||
    pathname.startsWith('/i18n/') ||
    pathname.startsWith('/data/') ||
    pathname.startsWith('/fonts/') ||
    pathname.startsWith('/logos/') ||
    pathname.startsWith('/icons/') ||
    pathname.startsWith('/images/');
  
  // Routes that require authentication
  const protectedRoutes = ['/dashboard', '/quotes', '/orders', '/profile', '/invoices', '/quote-request'];
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  
  // Admin routes
  const isAdminRoute = pathname.startsWith('/admin');
  
  // API admin routes
  const isAdminAPIRoute = pathname.startsWith('/api/admin');
  
  // API protected routes (customer API routes) - exclude auth routes
  const isProtectedAPIRoute = pathname.startsWith('/api/') && 
    !pathname.startsWith('/api/auth') && 
    !pathname.startsWith('/api/test') && 
    !pathname.startsWith('/api/webhooks/zoho-books/invoice') &&
    !pathname.startsWith('/api/webhooks/zoho-books/purchase-order') &&
    !pathname.startsWith('/api/carrier-quote') && 
    !pathname.startsWith('/api/customer-quote') &&
    !pathname.startsWith('/api/carrier/update-dates') && 
    !pathname.startsWith('/api/carrier/confirm-pickup') && 
    !pathname.startsWith('/api/contact') && 
    !pathname.startsWith('/api/vin-lookup') &&
    !pathname.startsWith('/api/quotes/anonymous') &&
    !pathname.startsWith('/api/public/') &&
    !pathname.startsWith('/api/cron') &&
    !pathname.startsWith('/api/orders/cancel') &&
    !isAdminAPIRoute;
  
  // Skip authentication for public routes and auth API routes
  if (isPublicRoute || pathname.startsWith('/api/auth/')) {
    return response;
  }
  
  // Get the auth token from cookies
  const authToken = request.cookies.get('auth-token');
  
  // If no authentication token and route requires auth, redirect to login
  if (!authToken || !authToken.value) {
    if (isAdminRoute || isProtectedRoute || isAdminAPIRoute || isProtectedAPIRoute) {
      console.log(`Middleware: No auth token found for ${pathname} at ${timestamp}, redirecting to login`);
      
      // For API routes, return JSON error instead of redirect
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        );
      }
      
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return response;
  }
  
  // Validate JWT token and check roles
  try {
    // Convert JWT_SECRET to Uint8Array for jose
    const secret = new TextEncoder().encode(JWT_SECRET);
    
    // Verify the JWT token
    const { payload } = await jwtVerify(authToken.value, secret);
    console.log("decoded =====>", payload);
    
    if (!payload.userId) {
      console.warn(`Middleware: Invalid token structure for ${pathname} at ${timestamp}`);
      
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Invalid token structure' },
          { status: 401 }
        );
      }
      
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    // Handle legacy tokens without role field - force re-authentication
    if (!payload.role) {
      console.warn(`Middleware: Legacy token without role detected for ${pathname} at ${timestamp}, clearing cookie and forcing re-login`);
      
      if (pathname.startsWith('/api/')) {
        const response = NextResponse.json(
          { error: 'Token update required - please login again' },
          { status: 401 }
        );
        response.cookies.delete('auth-token');
        return response;
      }
      
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('auth-token');
      return response;
    }

    // Handle truly legacy tokens that do not include organization identity.
    // organizationRole may be absent in newer org-membership model flows.
    if (!payload.organizationId) {
      console.warn(`Middleware: Legacy token without organizationId detected for ${pathname} at ${timestamp}, clearing cookie and forcing re-login`);
      
      if (pathname.startsWith('/api/')) {
        const response = NextResponse.json(
          { error: 'Organization context required - please login again' },
          { status: 401 }
        );
        response.cookies.delete('auth-token');
        return response;
      }
      
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('auth-token');
      return response;
    }
    
    const userRole = payload.role as string;
    
    // Check admin routes - require ADMIN role
    if (isAdminRoute || isAdminAPIRoute) {
      if (userRole !== 'ADMIN') {
        console.warn(`Middleware: Access denied for ${pathname}. User role: ${userRole}, required: ADMIN at ${timestamp}`);
        
        if (pathname.startsWith('/api/')) {
          return NextResponse.json(
            { error: 'Admin access required' },
            { status: 403 }
          );
        }
        
        // Redirect non-admin users trying to access admin routes to their dashboard
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
    
    // Check customer routes - prevent ADMIN from accessing customer routes
    if (isProtectedRoute && userRole === 'ADMIN') {
      console.warn(`Middleware: Admin user trying to access customer route ${pathname} at ${timestamp}, redirecting to admin dashboard`);
      return NextResponse.redirect(new URL('/admin/', request.url));
    }
    
    // Check customer API routes - allow both CUSTOMER and ADMIN for now (ADMIN might need to impersonate)
    if (isProtectedAPIRoute) {
      if (!['CUSTOMER', 'ADMIN'].includes(userRole)) {
        console.warn(`Middleware: Invalid role for API route ${pathname}. User role: ${userRole} at ${timestamp}`);
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }
    }
    
    console.log(`Middleware: Valid authentication and authorization for ${pathname}. User role: ${userRole} at ${timestamp}`);
    return response;
    
  } catch (error) {
    console.error(`Middleware: Token validation failed for ${pathname}:`, {
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp
    });
    
    // If this is a login API request and token is expired/invalid, clear the cookie and allow the request to proceed
    if (pathname === '/api/auth/login') {
      console.log(`Middleware: Clearing expired/invalid cookie for login attempt at ${timestamp}`);
      const response = NextResponse.next();
      response.cookies.delete('auth-token');
      return response;
    }
    
    // For other API routes, return authentication error and clear the cookie
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Authentication error' },
        { status: 401 }
      );
    }
    
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     * Note: We now include API routes for authentication and authorization
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
