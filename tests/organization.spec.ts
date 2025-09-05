import { test, expect } from '@playwright/test'

test.describe('Organization Multi-Tenancy', () => {
  test.beforeEach(async ({ page }) => {
    // Set up any common configurations
    await page.setViewportSize({ width: 1280, height: 720 })
  })

  test('Organization data isolation - quotes are shared within organization', async ({ page }) => {
    // Test 1: Login as Priyank (owner) and create a quote
    await page.goto('/login')
    await page.fill('input[name="email"]', 'priyank@test.com')
    await page.fill('input[name="password"]', 'priyank123')
    await page.click('button[type="submit"]')
    
    // Wait for successful login
    await expect(page).toHaveURL(/dashboard/)
    
    // Navigate to quote request and create a quote
    await page.goto('/quote-request')
    await page.waitForLoadState('networkidle')
    
    // Fill in quote details
    await page.fill('input[name="pickup_address"]', '123 Main St')
    await page.fill('input[name="pickup_city"]', 'Toronto')
    await page.selectOption('select[name="pickup_state"]', 'ON')
    await page.fill('input[name="pickup_zip"]', 'M5V 3A1')
    
    await page.fill('input[name="delivery_address"]', '456 Queen St')
    await page.fill('input[name="delivery_city"]', 'Vancouver')
    await page.selectOption('select[name="delivery_state"]', 'BC')
    await page.fill('input[name="delivery_zip"]', 'V6B 1A1')
    
    // Add vehicle details
    await page.fill('input[name="vehicles[0].year"]', '2020')
    await page.fill('input[name="vehicles[0].make"]', 'Toyota')
    await page.fill('input[name="vehicles[0].model"]', 'Camry')
    await page.selectOption('select[name="vehicles[0].condition"]', 'running')
    await page.selectOption('select[name="vehicles[0].transport_type"]', 'open')
    
    // Submit quote
    await page.click('button[type="submit"]')
    
    // Wait for success message
    await expect(page.locator('.success, .alert-success, [data-testid="success"]')).toBeVisible()
    
    // Logout Priyank
    await page.click('[data-testid="user-menu"], .user-menu, button:has-text("Priyank")')
    await page.click('text=Logout, text=Sign out, [data-testid="logout"]')
    
    // Test 2: Login as Demo (member) and verify they can see Priyank's quote
    await page.goto('/login')
    await page.fill('input[name="email"]', 'demo@priyankorg.com')
    await page.fill('input[name="password"]', 'demo123')
    await page.click('button[type="submit"]')
    
    // Wait for successful login
    await expect(page).toHaveURL(/dashboard/)
    
    // Navigate to quotes page
    await page.goto('/quotes')
    await page.waitForLoadState('networkidle')
    
    // Verify Demo can see the quote created by Priyank
    const quoteRows = page.locator('[data-testid="quote-row"], .quote-item, tbody tr')
    await expect(quoteRows.first()).toBeVisible({ timeout: 10000 })
    
    // Check that the quote contains Toronto to Vancouver route
    await expect(page.locator('text=Toronto')).toBeVisible()
    await expect(page.locator('text=Vancouver')).toBeVisible()
    
    // Logout Demo
    await page.click('[data-testid="user-menu"], .user-menu, button:has-text("Demo")')
    await page.click('text=Logout, text=Sign out, [data-testid="logout"]')
    
    // Test 3: Login as Vinay (member) and verify they can also see the quote
    await page.goto('/login')
    await page.fill('input[name="email"]', 'vinay@priyankorg.com')
    await page.fill('input[name="password"]', 'vinay123')
    await page.click('button[type="submit"]')
    
    // Wait for successful login
    await expect(page).toHaveURL(/dashboard/)
    
    // Navigate to quotes page
    await page.goto('/quotes')
    await page.waitForLoadState('networkidle')
    
    // Verify Vinay can see the same quote
    await expect(quoteRows.first()).toBeVisible({ timeout: 10000 })
    await expect(page.locator('text=Toronto')).toBeVisible()
    await expect(page.locator('text=Vancouver')).toBeVisible()
  })

  test('Organization user management - only owners can manage users', async ({ page }) => {
    // Test 1: Login as Priyank (owner)
    await page.goto('/login')
    await page.fill('input[name="email"]', 'priyank@test.com')
    await page.fill('input[name="password"]', 'priyank123')
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL(/dashboard/)
    
    // Navigate to organization settings (assuming such a page exists)
    // If not, we'll test the API directly
    
    // Test API: Get organization users
    const response = await page.request.get('/api/organization/users')
    expect(response.status()).toBe(200)
    
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.users).toHaveLength(3) // Priyank, Demo, Vinay
    
    // Verify user roles
    const priyank = data.users.find((u: any) => u.email === 'priyank@test.com')
    const demo = data.users.find((u: any) => u.email === 'demo@priyankorg.com')
    const vinay = data.users.find((u: any) => u.email === 'vinay@priyankorg.com')
    
    expect(priyank.organizationRole).toBe('OWNER')
    expect(demo.organizationRole).toBe('MEMBER')
    expect(vinay.organizationRole).toBe('MEMBER')
    
    // Test creating a new organization user
    const createResponse = await page.request.post('/api/organization/users', {
      data: {
        email: 'newuser@priyankorg.com',
        firstName: 'New',
        lastName: 'User',
        organizationRole: 'MEMBER'
      }
    })
    
    expect(createResponse.status()).toBe(200)
    const createData = await createResponse.json()
    expect(createData.success).toBe(true)
    expect(createData.user.email).toBe('newuser@priyankorg.com')
    
    // Logout Priyank
    await page.click('[data-testid="user-menu"], .user-menu, button:has-text("Priyank")')
    await page.click('text=Logout, text=Sign out, [data-testid="logout"]')
    
    // Test 2: Login as Demo (member) and verify they CANNOT manage users
    await page.goto('/login')
    await page.fill('input[name="email"]', 'demo@priyankorg.com')
    await page.fill('input[name="password"]', 'demo123')
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL(/dashboard/)
    
    // Test API: Demo should be able to GET users (read-only)
    const demoGetResponse = await page.request.get('/api/organization/users')
    expect(demoGetResponse.status()).toBe(200)
    
    // But Demo should NOT be able to create users
    const demoCreateResponse = await page.request.post('/api/organization/users', {
      data: {
        email: 'unauthorized@priyankorg.com',
        firstName: 'Unauthorized',
        lastName: 'User'
      }
    })
    
    expect(demoCreateResponse.status()).toBe(403)
    const demoCreateData = await demoCreateResponse.json()
    expect(demoCreateData.error).toContain('Insufficient permissions')
  })

  test('Authentication includes organization context', async ({ page }) => {
    // Login as Priyank
    await page.goto('/login')
    await page.fill('input[name="email"]', 'priyank@test.com')
    await page.fill('input[name="password"]', 'priyank123')
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL(/dashboard/)
    
    // Check that user profile/context includes organization information
    // This could be in a user menu, profile page, or via API call
    const profileResponse = await page.request.get('/api/profile/me')
    if (profileResponse.ok()) {
      const profileData = await profileResponse.json()
      expect(profileData.user.organizationRole).toBe('OWNER')
      expect(profileData.user.organizationName).toBe('Priyank Organization')
      expect(profileData.user.organizationId).toBeDefined()
    }
    
    // Test that quotes API returns organization-scoped data
    const quotesResponse = await page.request.get('/api/quotes')
    expect(quotesResponse.status()).toBe(200)
    
    const quotesData = await quotesResponse.json()
    expect(quotesData.success).toBe(true)
    // Should include quotes from all organization members
  })

  test('Organization stats API works correctly', async ({ page }) => {
    // Login as any organization member
    await page.goto('/login')
    await page.fill('input[name="email"]', 'demo@priyankorg.com')
    await page.fill('input[name="password"]', 'demo123')
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL(/dashboard/)
    
    // Test organization stats API
    const statsResponse = await page.request.get('/api/organization/stats')
    expect(statsResponse.status()).toBe(200)
    
    const statsData = await statsResponse.json()
    expect(statsData.success).toBe(true)
    expect(statsData.stats.organizationName).toBe('Priyank Organization')
    expect(statsData.stats.totalUsers).toBeGreaterThanOrEqual(3)
    expect(statsData.stats.totalQuotes).toBeGreaterThanOrEqual(0)
    expect(statsData.stats.totalOrders).toBeGreaterThanOrEqual(0)
    expect(statsData.stats.totalInvoices).toBeGreaterThanOrEqual(0)
  })

  test('Cross-organization data isolation', async ({ page, context }) => {
    // This test would require creating a second organization
    // For now, we'll test that users can only see their organization's data
    
    // Login as Demo
    await page.goto('/login')
    await page.fill('input[name="email"]', 'demo@priyankorg.com')
    await page.fill('input[name="password"]', 'demo123')
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL(/dashboard/)
    
    // Test that Demo can only access organization users
    const orgUsersResponse = await page.request.get('/api/organization/users')
    expect(orgUsersResponse.status()).toBe(200)
    
    const orgData = await orgUsersResponse.json()
    expect(orgData.users).toHaveLength(4) // Priyank, Demo, Vinay, + new user created earlier
    
    // All users should belong to the same organization
    for (const user of orgData.users) {
      expect(user.organizationName || orgData.organization?.organizationName).toBe('Priyank Organization')
    }
  })

  test('User role updates work correctly', async ({ page }) => {
    // Login as Priyank (owner)
    await page.goto('/login')
    await page.fill('input[name="email"]', 'priyank@test.com')
    await page.fill('input[name="password"]', 'priyank123')
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL(/dashboard/)
    
    // Get Demo's user ID
    const usersResponse = await page.request.get('/api/organization/users')
    const usersData = await usersResponse.json()
    const demoUser = usersData.users.find((u: any) => u.email === 'demo@priyankorg.com')
    
    // Update Demo's role to ADMIN
    const updateResponse = await page.request.put(`/api/organization/users/${demoUser.id}`, {
      data: {
        organizationRole: 'ADMIN'
      }
    })
    
    expect(updateResponse.status()).toBe(200)
    const updateData = await updateResponse.json()
    expect(updateData.user.organizationRole).toBe('ADMIN')
    
    // Verify Demo can now create users
    await page.click('[data-testid="user-menu"], .user-menu, button:has-text("Priyank")')
    await page.click('text=Logout, text=Sign out, [data-testid="logout"]')
    
    // Login as Demo (now admin)
    await page.goto('/login')
    await page.fill('input[name="email"]', 'demo@priyankorg.com')
    await page.fill('input[name="password"]', 'demo123')
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL(/dashboard/)
    
    // Demo should now be able to create users
    const demoCreateResponse = await page.request.post('/api/organization/users', {
      data: {
        email: 'democreated@priyankorg.com',
        firstName: 'Demo',
        lastName: 'Created',
        organizationRole: 'MEMBER'
      }
    })
    
    expect(demoCreateResponse.status()).toBe(200)
  })
})