# 🔧 Authentication Deployment Fix Guide

This guide contains the fixes for authentication and redirect issues between local development and live deployment at https://dev.centralfleet.ca/.

## 🚨 Critical Environment Variables

### Production Environment Setup

1. **Create production environment file** `.env.production`:
```env
# Authentication Configuration (CRITICAL)
JWT_SECRET="your-secure-production-jwt-secret"

# Cookie Configuration for Central Fleet
COOKIE_DOMAIN=".centralfleet.ca"

# Database
DATABASE_URL="your-production-database-url"

# Environment
NODE_ENV="production"
```

2. **Generate secure JWT secret**:
```bash
# Generate a cryptographically secure secret
openssl rand -base64 32
```

## 🔍 Root Cause Analysis

### Issues Fixed:

1. **JWT Secret Mismatch**
   - **Problem**: Using `'default-secret'` fallback in production
   - **Solution**: Mandatory JWT_SECRET environment variable with validation
   - **Impact**: Tokens now consistent between local and production

2. **Cookie Configuration**
   - **Problem**: Cookies not working across `dev.centralfleet.ca` subdomain
   - **Solution**: Added `COOKIE_DOMAIN=".centralfleet.ca"` for subdomain support
   - **Impact**: Cookies now shared across all Central Fleet subdomains

3. **Environment Validation**
   - **Problem**: No validation of critical environment variables
   - **Solution**: Added startup validation that throws errors if missing
   - **Impact**: Deployment will fail fast if misconfigured

4. **Security Headers**
   - **Problem**: Missing production security headers
   - **Solution**: Added security headers in middleware for production
   - **Impact**: Enhanced security posture

## 📋 Deployment Checklist

### Pre-Deployment Steps:

- [ ] Set `JWT_SECRET` environment variable in production
- [ ] Set `COOKIE_DOMAIN=".centralfleet.ca"` in production
- [ ] Set `NODE_ENV="production"` in production
- [ ] Verify database connection string is correct
- [ ] Test authentication flow in staging environment

### Verification Steps:

1. **Test Authentication API**:
```bash
curl -X POST https://dev.centralfleet.ca/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"your-test-email","password":"your-test-password"}' \
  -v
```

2. **Check Browser Dev Tools**:
   - Network Tab: Verify `/api/auth/login` returns 200
   - Application Tab: Verify `auth-token` cookie is set with correct domain
   - Console: Look for authentication success logs

3. **Test Redirect Flow**:
   - Admin users should redirect to `/admin`
   - Regular users should redirect to `/dashboard`
   - Failed auth should stay on `/login` with error message

## 🛠️ Files Changed

### Core Authentication Files:
- `lib/auth.ts` - Added JWT secret validation and environment config
- `app/api/auth/login/route.ts` - Improved cookie settings and error handling
- `app/api/auth/logout/route.ts` - Consistent cookie configuration
- `contexts/auth-context.tsx` - Enhanced error handling and logging
- `middleware.ts` - Added JWT validation and security headers

### Configuration Files:
- `sample.env` - Updated with all required environment variables
- `.env.production.example` - Complete production environment template
- `DEPLOYMENT_AUTH_FIX.md` - This deployment guide

## 🔒 Security Improvements

### Authentication Security:
- ✅ Mandatory JWT secret validation
- ✅ HTTP-only cookies with secure flags
- ✅ Proper cookie domain configuration
- ✅ Enhanced error logging (no sensitive data)
- ✅ Token validation in middleware

### Production Security Headers:
- ✅ X-Frame-Options: DENY
- ✅ X-Content-Type-Options: nosniff
- ✅ Referrer-Policy: strict-origin-when-cross-origin
- ✅ X-XSS-Protection: 1; mode=block

## 🐛 Debugging Production Issues

### Common Issues and Solutions:

1. **"JWT_SECRET environment variable is required" Error**
   - **Cause**: Missing JWT_SECRET in production
   - **Solution**: Add JWT_SECRET to production environment

2. **Users not redirected after login**
   - **Cause**: Cookies not being set/read properly
   - **Solution**: Verify COOKIE_DOMAIN is set correctly

3. **Token validation errors**
   - **Cause**: JWT secret mismatch between environments
   - **Solution**: Ensure same JWT_SECRET in all environments

4. **Authentication works locally but not in production**
   - **Cause**: HTTPS cookie security requirements
   - **Solution**: Verify production is using HTTPS

### Debug Commands:

```bash
# Check environment variables in production
echo $JWT_SECRET
echo $COOKIE_DOMAIN
echo $NODE_ENV

# Test cookie creation
curl -X POST https://dev.centralfleet.ca/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}' \
  -c cookies.txt -v

# Test cookie reading
curl -X GET https://dev.centralfleet.ca/api/profile/me \
  -b cookies.txt -v
```

## ✅ Success Indicators

After deployment, you should see:
- ✅ Successful login returns 200 with user data
- ✅ `auth-token` cookie set with correct domain
- ✅ Automatic redirect to appropriate dashboard
- ✅ Admin routes protected with proper role validation
- ✅ Detailed logging for debugging (check server logs)

## 📞 Support

If issues persist after implementing these fixes:

1. Check server logs for detailed error messages
2. Verify all environment variables are set correctly
3. Test authentication API endpoints directly
4. Validate cookie settings in browser dev tools

The enhanced logging will provide detailed information about where the authentication flow is failing.