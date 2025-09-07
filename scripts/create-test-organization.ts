#!/usr/bin/env npx tsx

/**
 * Script to create a test organization with Priyank, Demo, and Vinay
 * 
 * This script:
 * 1. Creates Priyank as organization owner
 * 2. Creates Demo and Vinay as organization users under Priyank
 * 3. Validates the organization structure
 * 
 * Run with: npx tsx scripts/create-test-organization.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('🚀 Creating test organization...')
    
    // Step 1: Create or update Priyank as organization owner
    console.log('\n📋 Step 1: Setting up Priyank as organization owner...')
    
    let priyankUser = await prisma.user.findUnique({
      where: { email: 'priyank@test.com' }
    })
    
    if (!priyankUser) {
      // Create Priyank user
      const hashedPassword = await bcrypt.hash('priyank123', 10)
      
      priyankUser = await prisma.user.create({
        data: {
          email: 'priyank@test.com',
          passwordHash: hashedPassword,
          firstName: 'Priyank',
          lastName: 'Owner',
          company: 'Priyank Organization',
          role: 'CUSTOMER',
          organizationRole: 'OWNER',
          organizationName: 'Priyank Organization',
          parentUserId: null, // Root of the organization
          isEmailVerified: true
        }
      })
      
      console.log(`✅ Created Priyank user: ${priyankUser.email} (ID: ${priyankUser.id})`)
    } else {
      // Update existing Priyank user
      priyankUser = await prisma.user.update({
        where: { id: priyankUser.id },
        data: {
          organizationRole: 'OWNER',
          organizationName: 'Priyank Organization',
          parentUserId: null,
          company: 'Priyank Organization'
        }
      })
      
      console.log(`✅ Updated existing Priyank user: ${priyankUser.email} (ID: ${priyankUser.id})`)
    }
    
    // Step 2: Create or update Demo user
    console.log('\n📋 Step 2: Setting up Demo user...')
    
    let demoUser = await prisma.user.findUnique({
      where: { email: 'demo@priyankorg.com' }
    })
    
    if (!demoUser) {
      // Create Demo user
      const hashedPassword = await bcrypt.hash('demo123', 10)
      
      demoUser = await prisma.user.create({
        data: {
          email: 'demo@priyankorg.com',
          passwordHash: hashedPassword,
          firstName: 'Demo',
          lastName: 'User',
          company: 'Priyank Organization',
          role: 'CUSTOMER',
          organizationRole: 'MEMBER',
          organizationName: 'Priyank Organization',
          parentUserId: priyankUser.id,
          isEmailVerified: true
        }
      })
      
      console.log(`✅ Created Demo user: ${demoUser.email} (ID: ${demoUser.id})`)
    } else {
      // Update existing Demo user
      demoUser = await prisma.user.update({
        where: { id: demoUser.id },
        data: {
          organizationRole: 'MEMBER',
          organizationName: 'Priyank Organization',
          parentUserId: priyankUser.id,
          company: 'Priyank Organization'
        }
      })
      
      console.log(`✅ Updated existing Demo user: ${demoUser.email} (ID: ${demoUser.id})`)
    }
    
    // Step 3: Create or update Vinay user
    console.log('\n📋 Step 3: Setting up Vinay user...')
    
    let vinayUser = await prisma.user.findUnique({
      where: { email: 'vinay@priyankorg.com' }
    })
    
    if (!vinayUser) {
      // Create Vinay user
      const hashedPassword = await bcrypt.hash('vinay123', 10)
      
      vinayUser = await prisma.user.create({
        data: {
          email: 'vinay@priyankorg.com',
          passwordHash: hashedPassword,
          firstName: 'Vinay',
          lastName: 'User',
          company: 'Priyank Organization',
          role: 'CUSTOMER',
          organizationRole: 'MEMBER',
          organizationName: 'Priyank Organization',
          parentUserId: priyankUser.id,
          isEmailVerified: true
        }
      })
      
      console.log(`✅ Created Vinay user: ${vinayUser.email} (ID: ${vinayUser.id})`)
    } else {
      // Update existing Vinay user
      vinayUser = await prisma.user.update({
        where: { id: vinayUser.id },
        data: {
          organizationRole: 'MEMBER',
          organizationName: 'Priyank Organization',
          parentUserId: priyankUser.id,
          company: 'Priyank Organization'
        }
      })
      
      console.log(`✅ Updated existing Vinay user: ${vinayUser.email} (ID: ${vinayUser.id})`)
    }
    
    // Step 4: Validate organization structure
    console.log('\n📋 Step 4: Validating organization structure...')
    
    const organizationUsers = await prisma.user.findMany({
      where: {
        OR: [
          { id: priyankUser.id }, // Priyank (owner)
          { parentUserId: priyankUser.id } // Organization members
        ]
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        organizationRole: true,
        organizationName: true,
        parentUserId: true
      },
      orderBy: [
        { organizationRole: 'asc' },
        { firstName: 'asc' }
      ]
    })
    
    console.log('\n📊 Organization Structure:')
    console.log('========================')
    
    for (const user of organizationUsers) {
      const role = user.organizationRole
      const isOwner = role === 'OWNER' && !user.parentUserId
      const indicator = isOwner ? '👑' : '👤'
      
      console.log(`${indicator} ${user.firstName} ${user.lastName} (${user.email})`)
      console.log(`   ID: ${user.id}`)
      console.log(`   Role: ${role}`)
      console.log(`   Organization: ${user.organizationName}`)
      console.log(`   Parent User ID: ${user.parentUserId || 'N/A (Root)'}`)
      console.log('')
    }
    
    // Test organization access with helper functions
    console.log('📋 Step 5: Testing organization helper functions...')
    
    const { getOrganizationUserIds, getOrganizationInfo } = await import('../lib/organization')
    
    // Test from Priyank's perspective (owner)
    const priyankAccessIds = await getOrganizationUserIds(priyankUser.id)
    console.log(`Priyank (ID: ${priyankUser.id}) can access user IDs: ${priyankAccessIds.join(', ')}`)
    
    // Test from Demo's perspective (member)
    const demoAccessIds = await getOrganizationUserIds(demoUser.id)
    console.log(`Demo (ID: ${demoUser.id}) can access user IDs: ${demoAccessIds.join(', ')}`)
    
    // Test from Vinay's perspective (member)
    const vinayAccessIds = await getOrganizationUserIds(vinayUser.id)
    console.log(`Vinay (ID: ${vinayUser.id}) can access user IDs: ${vinayAccessIds.join(', ')}`)
    
    // Test organization info
    const orgInfo = await getOrganizationInfo(priyankUser.id)
    console.log(`Organization info:`, JSON.stringify(orgInfo, null, 2))
    
    // Verify all users have access to the same organization data
    const allEqual = JSON.stringify(priyankAccessIds.sort()) === JSON.stringify(demoAccessIds.sort()) && 
                     JSON.stringify(demoAccessIds.sort()) === JSON.stringify(vinayAccessIds.sort())
    
    if (allEqual) {
      console.log('✅ Organization access validation passed - all users have access to same data')
    } else {
      console.log('❌ Organization access validation failed - users have different access')
      console.log('Priyank access:', priyankAccessIds)
      console.log('Demo access:', demoAccessIds)
      console.log('Vinay access:', vinayAccessIds)
    }
    
    console.log('\n🎉 Test organization created successfully!')
    console.log('\n📝 Summary:')
    console.log(`- Organization Owner: ${priyankUser.firstName} ${priyankUser.lastName} (${priyankUser.email}) - ID: ${priyankUser.id}`)
    console.log(`- Organization Members: ${organizationUsers.length - 1} users`)
    console.log(`- Total Users in Organization: ${organizationUsers.length}`)
    
    console.log('\n🔐 Login Credentials:')
    console.log('- Priyank: priyank@test.com / priyank123')
    console.log('- Demo: demo@priyankorg.com / demo123')
    console.log('- Vinay: vinay@priyankorg.com / vinay123')
    
    console.log('\n🧪 Test Instructions:')
    console.log('1. Login with any of the above credentials')
    console.log('2. Create quotes/orders - they should be visible to all organization members')
    console.log('3. Test organization management APIs at /api/organization/users')
    console.log('4. Only Priyank (OWNER) should be able to manage organization users')
    
  } catch (error) {
    console.error('❌ Organization creation failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error('Unexpected error:', e)
  process.exit(1)
})