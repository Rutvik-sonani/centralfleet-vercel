#!/usr/bin/env npx tsx

/**
 * Migration script to set up organization structure
 * 
 * This script:
 * 1. Sets Priyank (User ID: 32) as organization owner
 * 2. Creates Demo and Vinay as organization users under Priyank
 * 3. Validates the migration
 * 
 * Run with: npx tsx scripts/migrate-to-organizations.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('🚀 Starting organization migration...')
    
    // Step 1: Update Priyank to be organization owner
    console.log('\n📋 Step 1: Setting up Priyank as organization owner...')
    
    const priyankUser = await prisma.user.findUnique({
      where: { id: 32 },
      select: { 
        id: true, 
        email: true, 
        firstName: true, 
        lastName: true,
        organizationRole: true,
        organizationName: true,
        parentUserId: true
      }
    })
    
    if (!priyankUser) {
      throw new Error('Priyank (User ID: 32) not found in database')
    }
    
    console.log(`Found user: ${priyankUser.firstName} ${priyankUser.lastName} (${priyankUser.email})`)
    
    // Update Priyank to be organization owner
    const updatedPriyank = await prisma.user.update({
      where: { id: 32 },
      data: {
        organizationRole: 'OWNER',
        organizationName: 'Priyank Organization',
        parentUserId: null // Ensure he's the root of the organization
      }
    })
    
    console.log(`✅ Updated ${updatedPriyank.firstName} as organization owner`)
    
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
          parentUserId: 32,
          isEmailVerified: true
        }
      })
      
      console.log(`✅ Created Demo user: ${demoUser.email}`)
    } else {
      // Update existing Demo user
      demoUser = await prisma.user.update({
        where: { id: demoUser.id },
        data: {
          organizationRole: 'MEMBER',
          organizationName: 'Priyank Organization',
          parentUserId: 32,
          company: 'Priyank Organization'
        }
      })
      
      console.log(`✅ Updated existing Demo user: ${demoUser.email}`)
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
          parentUserId: 32,
          isEmailVerified: true
        }
      })
      
      console.log(`✅ Created Vinay user: ${vinayUser.email}`)
    } else {
      // Update existing Vinay user
      vinayUser = await prisma.user.update({
        where: { id: vinayUser.id },
        data: {
          organizationRole: 'MEMBER',
          organizationName: 'Priyank Organization',
          parentUserId: 32,
          company: 'Priyank Organization'
        }
      })
      
      console.log(`✅ Updated existing Vinay user: ${vinayUser.email}`)
    }
    
    // Step 4: Validate migration
    console.log('\n📋 Step 4: Validating organization structure...')
    
    const organizationUsers = await prisma.user.findMany({
      where: {
        OR: [
          { id: 32 }, // Priyank (owner)
          { parentUserId: 32 } // Organization members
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
      console.log(`   Role: ${role}`)
      console.log(`   Organization: ${user.organizationName}`)
      console.log(`   Parent User ID: ${user.parentUserId || 'N/A (Root)'}`)
      console.log('')
    }
    
    // Test organization access with helper functions
    console.log('📋 Step 5: Testing organization helper functions...')
    
    const { getOrganizationUserIds } = await import('../lib/organization')
    
    // Test from Priyank's perspective (owner)
    const priyankAccessIds = await getOrganizationUserIds(32)
    console.log(`Priyank can access user IDs: ${priyankAccessIds.join(', ')}`)
    
    // Test from Demo's perspective (member)
    const demoAccessIds = await getOrganizationUserIds(demoUser.id)
    console.log(`Demo can access user IDs: ${demoAccessIds.join(', ')}`)
    
    // Test from Vinay's perspective (member)
    const vinayAccessIds = await getOrganizationUserIds(vinayUser.id)
    console.log(`Vinay can access user IDs: ${vinayAccessIds.join(', ')}`)
    
    // Verify all users have access to the same organization data
    const allEqual = JSON.stringify(priyankAccessIds.sort()) === JSON.stringify(demoAccessIds.sort()) && 
                     JSON.stringify(demoAccessIds.sort()) === JSON.stringify(vinayAccessIds.sort())
    
    if (allEqual) {
      console.log('✅ Organization access validation passed - all users have access to same data')
    } else {
      console.log('❌ Organization access validation failed - users have different access')
    }
    
    console.log('\n🎉 Organization migration completed successfully!')
    console.log('\n📝 Summary:')
    console.log(`- Organization Owner: ${priyankUser.firstName} ${priyankUser.lastName} (${priyankUser.email})`)
    console.log(`- Organization Members: ${organizationUsers.length - 1} users`)
    console.log(`- Total Users in Organization: ${organizationUsers.length}`)
    
    console.log('\n🔐 Login Credentials:')
    console.log('- Priyank: Use existing password')
    console.log('- Demo: demo@priyankorg.com / demo123')
    console.log('- Vinay: vinay@priyankorg.com / vinay123')
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error('Unexpected error:', e)
  process.exit(1)
})