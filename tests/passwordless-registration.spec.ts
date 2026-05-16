import { test, expect } from '@playwright/test'
import { prisma } from '../lib/prisma'

test.describe('Passwordless Registration Flow', () => {
  const testUser = {
    firstName: 'John',
    lastName: 'Doe',
    email: `test+${Date.now()}@example.com`,
    company: 'Test Company LLC'
  }
  const testPassword = 'testPassword123'

  let verificationToken: string | null = null

  // Cleanup after each test
  test.afterEach(async () => {
    try {
      const users = await prisma.user.findMany({
        where: { email: testUser.email },
        select: { id: true },
      })
      for (const u of users) {
        await prisma.organizationMembership.deleteMany({ where: { userId: u.id } })
        await prisma.organization.deleteMany({ where: { primaryUserId: u.id } })
      }
      // Clean up test user and verification tokens
      await prisma.emailVerificationToken.deleteMany({
        where: { email: testUser.email }
      })
      await prisma.user.deleteMany({
        where: { email: testUser.email }
      })
    } catch (error) {
      console.log('Cleanup error (may be expected):', error)
    }
  })

  test('register-invite API creates Organization and ACTIVE OWNER membership', async ({
    request,
  }) => {
    const email = `orgmem+${Date.now()}@example.com`
    const company = 'Org Mem Company LLC'
    try {
      const res = await request.post('/api/auth/register-invite', {
        data: {
          firstName: 'Org',
          lastName: 'Member',
          email,
          company,
          billingAddress: {
            fullName: 'Org Member',
            address: '123 Test Street',
            city: 'Austin',
            province: 'TX',
            postalCode: '78701',
            country: 'US',
          },
        },
      })
      expect(res.status()).toBe(201)

      const createdUser = await prisma.user.findUnique({
        where: { email },
      })
      expect(createdUser).toBeTruthy()

      const org = await prisma.organization.findFirst({
        where: { primaryUserId: createdUser!.id },
      })
      expect(org).toBeTruthy()
      expect(org!.name).toBe(company)

      const membership = await prisma.organizationMembership.findUnique({
        where: {
          organizationId_userId: {
            organizationId: org!.id,
            userId: createdUser!.id,
          },
        },
      })
      expect(membership).toBeTruthy()
      expect(membership!.role).toBe('OWNER')
      expect(membership!.portalStatus).toBe('ACTIVE')
    } finally {
      const u = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      })
      if (u) {
        await prisma.organizationMembership.deleteMany({ where: { userId: u.id } })
        await prisma.organization.deleteMany({ where: { primaryUserId: u.id } })
        await prisma.emailVerificationToken.deleteMany({ where: { userId: u.id } })
        await prisma.address.deleteMany({ where: { userId: u.id } })
        await prisma.user.deleteMany({ where: { id: u.id } })
      }
    }
  })

  test('should complete full passwordless registration flow', async ({ page }) => {
    // Step 1: Navigate to registration page
    await page.goto('/register')
    
    await expect(page).toHaveTitle(/Central Fleet/)
    await expect(page.locator('h1')).toContainText('Central Fleet')
    await expect(page.locator('text=Create Your Account')).toBeVisible()

    // Step 2: Fill out registration form
    await page.fill('#firstName', testUser.firstName)
    await page.fill('#lastName', testUser.lastName)
    await page.fill('#email', testUser.email)
    await page.fill('#company', testUser.company)
    await page.fill('#billing-address', '123 Test Street, Austin, TX 78701, USA')

    // Step 3: Submit registration form
    await page.click('button[type="submit"]')

    // Step 4: Verify success message
    await expect(page.locator('text=Registration Successful!')).toBeVisible()
    await expect(page.locator(`text=${testUser.email}`)).toBeVisible()
    await expect(page.locator('text=Check Your Email')).toBeVisible()

    // Step 5: Verify user was created in database
    const createdUser = await prisma.user.findUnique({
      where: { email: testUser.email },
      include: { emailVerificationTokens: true }
    })

    expect(createdUser).toBeTruthy()
    expect(createdUser?.firstName).toBe(testUser.firstName)
    expect(createdUser?.lastName).toBe(testUser.lastName)
    expect(createdUser?.company).toBe(testUser.company)
    expect(createdUser?.isEmailVerified).toBe(false)
    expect(createdUser?.passwordHash).toBeNull()
    expect(createdUser?.emailVerificationTokens).toHaveLength(1)

    const org = await prisma.organization.findFirst({
      where: { primaryUserId: createdUser!.id },
    })
    expect(org).toBeTruthy()
    expect(org!.name).toBe(testUser.company)
    const membership = await prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: org!.id,
          userId: createdUser!.id,
        },
      },
    })
    expect(membership).toBeTruthy()
    expect(membership!.role).toBe('OWNER')
    expect(membership!.portalStatus).toBe('ACTIVE')

    // Get the verification token for the next step
    verificationToken = createdUser?.emailVerificationTokens[0]?.token || null
    expect(verificationToken).toBeTruthy()

    // Step 6: Navigate to email verification page (simulating email click)
    await page.goto(`/auth/verify-email/${verificationToken}`)

    // Step 7: Verify email verification page loads correctly
    await expect(page.locator('text=Set Your Password')).toBeVisible()
    await expect(page.locator('text=Email Verified!')).toBeVisible()
    await expect(page.locator(`text=Welcome ${testUser.firstName} ${testUser.lastName}`)).toBeVisible()

    // Step 8: Fill out password form
    await page.fill('#password', testPassword)
    await page.fill('#confirmPassword', testPassword)

    // Step 9: Submit password form
    await page.click('button[type="submit"]')

    // Step 10: Verify password setup success
    await expect(page.locator('text=Account Setup Complete!')).toBeVisible()
    await expect(page.locator('text=Your password has been set successfully')).toBeVisible()

    // Wait for redirect or click login link
    await page.waitForTimeout(1000)
    
    // Check if we're redirected to login, or click the login link
    if (!page.url().includes('/login')) {
      await page.click('text=Click here if not redirected automatically')
    }

    // Step 11: Verify we can now login with the created account
    await expect(page).toHaveURL(/.*\/login/)
    
    await page.fill('input[type="email"]', testUser.email)
    await page.fill('input[type="password"]', testPassword)
    await page.click('button[type="submit"]')

    // Step 12: Verify successful login and redirect to dashboard
    await expect(page).toHaveURL(/.*\/dashboard/)
    
    // Step 13: Final verification - check user status in database
    const finalUser = await prisma.user.findUnique({
      where: { email: testUser.email }
    })

    expect(finalUser?.isEmailVerified).toBe(true)
    expect(finalUser?.passwordHash).toBeTruthy()

    // Verify verification token was marked as used
    const usedToken = await prisma.emailVerificationToken.findUnique({
      where: { token: verificationToken! }
    })
    expect(usedToken?.isUsed).toBe(true)
  })

  test('should handle invalid verification token', async ({ page }) => {
    const invalidToken = 'invalid-token-12345'
    
    await page.goto(`/auth/verify-email/${invalidToken}`)
    
    await expect(page.locator('text=Invalid Link')).toBeVisible()
    await expect(page.locator('text=This verification link is not valid')).toBeVisible()
    await expect(page.locator('text=Go to Login')).toBeVisible()
    await expect(page.locator('text=Register Again')).toBeVisible()
  })

  test('should handle expired verification token', async ({ page }) => {
    // Create user and expired token
    const user = await prisma.user.create({
      data: {
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        company: testUser.company,
        role: 'CUSTOMER',
        isEmailVerified: false,
        passwordHash: null
      }
    })

    const expiredDate = new Date()
    expiredDate.setHours(expiredDate.getHours() - 25) // Expired 25 hours ago

    const expiredToken = await prisma.emailVerificationToken.create({
      data: {
        token: 'expired-token-12345',
        userId: user.id,
        email: testUser.email,
        expiresAt: expiredDate
      }
    })

    await page.goto(`/auth/verify-email/${expiredToken.token}`)
    
    await expect(page.locator('text=Link Expired')).toBeVisible()
    await expect(page.locator('text=This verification link has expired')).toBeVisible()
  })

  test('should validate required fields on registration', async ({ page }) => {
    await page.goto('/register')

    // Try to submit empty form
    await page.click('button[type="submit"]')
    
    await expect(page.locator('text=All personal information fields are required')).toBeVisible()

    // Try with invalid email
    await page.fill('#firstName', testUser.firstName)
    await page.fill('#lastName', testUser.lastName)
    await page.fill('#email', 'invalid-email')
    await page.fill('#company', testUser.company)
    
    await page.click('button[type="submit"]')
    
    await expect(page.locator('text=Please enter a valid email address')).toBeVisible()
  })

  test('should validate password requirements', async ({ page }) => {
    // Create user and token first
    const user = await prisma.user.create({
      data: {
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        company: testUser.company,
        role: 'CUSTOMER',
        isEmailVerified: false,
        passwordHash: null
      }
    })

    const futureDate = new Date()
    futureDate.setHours(futureDate.getHours() + 24)

    const validToken = await prisma.emailVerificationToken.create({
      data: {
        token: 'valid-token-12345',
        userId: user.id,
        email: testUser.email,
        expiresAt: futureDate
      }
    })

    await page.goto(`/auth/verify-email/${validToken.token}`)
    
    // Test short password
    await page.fill('#password', '123')
    await page.fill('#confirmPassword', '123')
    await page.click('button[type="submit"]')
    
    await expect(page.locator('text=Password must be at least 6 characters long')).toBeVisible()

    // Test mismatched passwords
    await page.fill('#password', testPassword)
    await page.fill('#confirmPassword', 'differentPassword')
    await page.click('button[type="submit"]')
    
    await expect(page.locator('text=Passwords do not match')).toBeVisible()
  })

  test('should link existing verified email to organization on signup', async ({ page }) => {
    const existingUser = await prisma.user.create({
      data: {
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        company: 'Other Company LLC',
        role: 'CUSTOMER',
        isEmailVerified: true,
        passwordHash: 'existing-hash',
      },
    })

    await page.goto('/register')

    await page.fill('#firstName', testUser.firstName)
    await page.fill('#lastName', testUser.lastName)
    await page.fill('#email', testUser.email)
    await page.fill('#company', testUser.company)
    await page.fill('#billing-address', '789 Join St, Austin, TX 78701, USA')

    await page.click('button[type="submit"]')

    await expect(page.locator('text=Sign in to access this organization')).toBeVisible()

    const membership = await prisma.organizationMembership.findFirst({
      where: { userId: existingUser.id },
      include: { organization: true },
    })
    expect(membership).toBeTruthy()
    expect(membership?.organization.name).toBe(testUser.company)
  })

  test('register-invite joins existing organization when company name matches', async ({
    request,
  }) => {
    const company = `Shared Co ${Date.now()}`
    const ownerEmail = `owner+${Date.now()}@example.com`
    const memberEmail = `member+${Date.now()}@example.com`

    const ownerRes = await request.post('/api/auth/register-invite', {
      data: {
        firstName: 'Owner',
        lastName: 'User',
        email: ownerEmail,
        company,
        billingAddress: {
          fullName: 'Owner User',
          address: '1 Main St',
          city: 'Austin',
          province: 'TX',
          postalCode: '78701',
          country: 'US',
        },
      },
    })
    expect(ownerRes.status()).toBe(201)

    const owner = await prisma.user.findUnique({ where: { email: ownerEmail } })
    const ownerOrg = await prisma.organization.findFirst({
      where: { primaryUserId: owner!.id },
    })
    expect(ownerOrg).toBeTruthy()

    const memberRes = await request.post('/api/auth/register-invite', {
      data: {
        firstName: 'Member',
        lastName: 'User',
        email: memberEmail,
        company,
        billingAddress: {
          fullName: 'Member User',
          address: '2 Main St',
          city: 'Austin',
          province: 'TX',
          postalCode: '78701',
          country: 'US',
        },
      },
    })
    expect(memberRes.status()).toBe(201)
    const memberBody = await memberRes.json()
    expect(memberBody.user.joinedExistingOrganization).toBe(true)
    expect(memberBody.user.organizationId).toBe(ownerOrg!.id)

    const member = await prisma.user.findUnique({ where: { email: memberEmail } })
    const memberMembership = await prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: ownerOrg!.id,
          userId: member!.id,
        },
      },
    })
    expect(memberMembership?.role).toBe('MEMBER')

    await prisma.organizationMembership.deleteMany({
      where: { organizationId: ownerOrg!.id },
    })
    await prisma.organization.delete({ where: { id: ownerOrg!.id } })
    await prisma.emailVerificationToken.deleteMany({
      where: { userId: { in: [owner!.id, member!.id] } },
    })
    await prisma.address.deleteMany({
      where: { userId: { in: [owner!.id, member!.id] } },
    })
    await prisma.user.deleteMany({
      where: { id: { in: [owner!.id, member!.id] } },
    })
  })
})