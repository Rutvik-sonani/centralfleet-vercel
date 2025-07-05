// Authentication Fix Script
// Run this in the browser console to fix authentication issues

async function fixAuthentication() {
  console.log('🔧 Starting authentication fix...')
  
  try {
    // Step 1: Create test user if needed
    console.log('📝 Creating test user...')
    const createUserResponse = await fetch('/api/auth/create-test-user', {
      method: 'POST',
      credentials: 'include'
    })
    
    const createUserData = await createUserResponse.json()
    console.log('Create user response:', createUserData)
    
    // Step 2: Login with test credentials
    console.log('🔑 Logging in...')
    const loginResponse = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        email: 'fahim@gmail.com',
        password: 'password123'
      })
    })
    
    const loginData = await loginResponse.json()
    console.log('Login response:', loginData)
    
    if (loginData.success) {
      // Store user data in localStorage
      localStorage.setItem('central-fleet-user', JSON.stringify(loginData.user))
      localStorage.setItem('central-fleet-token', loginData.token)
      
      console.log('✅ Authentication fixed successfully!')
      console.log('🔄 Refreshing page...')
      window.location.reload()
    } else {
      console.error('❌ Login failed:', loginData.error)
    }
    
  } catch (error) {
    console.error('❌ Fix failed:', error)
  }
}

// Run the fix
fixAuthentication()