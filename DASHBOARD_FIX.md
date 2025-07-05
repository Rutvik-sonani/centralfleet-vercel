# Dashboard Authentication Fix

## Problem
Getting "Failed to load dashboard data" error when accessing `/dashboard`.

## Root Cause
Authentication mismatch between client-side storage and server-side HTTP-only cookies.

## Quick Fix

### Option 1: Use the Fix Tool (Recommended)
1. Navigate to: `http://localhost:3000/fix-auth.html`
2. Click "Login as Admin" or "Login as Test User"
3. The tool will automatically fix your authentication
4. You'll be redirected to the dashboard

### Option 2: Manual Login
1. Go to the login page: `http://localhost:3000/login`
2. Use these test credentials:
   - **Admin**: `admin@centralfleet.com` / `admin123`
   - **Test User**: `yirof17735@iridales.com` / `password123`

### Option 3: Browser Console Fix
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Paste and run this script:

```javascript
// Quick auth fix script
async function fixAuth() {
  try {
    // Login with test credentials
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: 'yirof17735@iridales.com',
        password: 'password123'
      })
    });
    
    const data = await response.json();
    if (data.success) {
      localStorage.setItem('central-fleet-user', JSON.stringify(data.user));
      localStorage.setItem('central-fleet-token', data.token);
      console.log('✅ Authentication fixed!');
      window.location.reload();
    } else {
      console.error('❌ Login failed:', data.error);
    }
  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}
fixAuth();
```

## Why This Happens
The dashboard requires both:
1. **HTTP-only cookies** (for server-side API authentication)
2. **localStorage tokens** (for client-side auth context)

Some users may have one but not the other, causing authentication failures.

## Available Test Accounts
- **Admin**: `admin@centralfleet.com` / `admin123`
- **Test User**: `yirof17735@iridales.com` / `password123`
- **User 9**: `user9@test.com` / `password123`

## Verification
After fixing authentication, you should see:
1. Dashboard loads successfully at `/dashboard`
2. Stats cards show data (not just "0")
3. Recent orders and quotes appear
4. No authentication errors in browser console

## Technical Details
- Server expects HTTP-only `auth-token` cookie
- Client expects `central-fleet-user` and `central-fleet-token` in localStorage
- Login API sets both automatically
- Fix tool ensures both are properly set