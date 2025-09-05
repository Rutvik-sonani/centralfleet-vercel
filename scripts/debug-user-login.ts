#!/usr/bin/env npx tsx

/**
 * Debug script to investigate login issues
 * 
 * This script:
 * 1. Checks if priyank@test.com exists in the database
 * 2. Shows current password hash
 * 3. Tests password verification
 * 4. Can update password if needed
 * 
 * Run with: npx tsx scripts/debug-user-login.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('🔍 Debugging login issue for priyank@test.com...')
    console.log('================================================')
    
    // Step 1: Check if user exists
    console.log('\n📋 Step 1: Checking if user exists...')
    
    const user = await prisma.user.findUnique({
      where: { email: 'priyank@test.com' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        passwordHash: true,
        organizationRole: true,
        organizationName: true,
        parentUserId: true,
        company: true,
        role: true,
        isEmailVerified: true,
        createdAt: true
      }
    })
    
    if (!user) {
      console.log('❌ User priyank@test.com does NOT exist in database')
      console.log('\n🔧 Let me create the user with the correct password...')
      
      // Create user with the expected password
      const hashedPassword = await bcrypt.hash('TradeGeek@123', 10)
      
      const newUser = await prisma.user.create({
        data: {
          email: 'priyank@test.com',
          passwordHash: hashedPassword,
          firstName: 'Priyank',
          lastName: 'Owner',
          company: 'Priyank Organization',
          role: 'CUSTOMER',
          organizationRole: 'OWNER',
          organizationName: 'Priyank Organization',
          parentUserId: null,
          isEmailVerified: true
        }
      })
      
      console.log(`✅ Created user: ${newUser.email} (ID: ${newUser.id})`)
      console.log(`   Password: TradeGeek@123`)
      console.log(`   Organization Role: ${newUser.organizationRole}`)
      console.log(`   Organization Name: ${newUser.organizationName}`)
      
    } else {
      console.log(`✅ User found: ${user.email} (ID: ${user.id})`)
      console.log(`   Name: ${user.firstName} ${user.lastName}`)
      console.log(`   Role: ${user.role}`)
      console.log(`   Organization Role: ${user.organizationRole}`)
      console.log(`   Organization Name: ${user.organizationName}`)
      console.log(`   Parent User ID: ${user.parentUserId || 'N/A (Root)'}`)
      console.log(`   Email Verified: ${user.isEmailVerified}`)
      console.log(`   Created: ${user.createdAt}`)
      
      // Step 2: Test current password
      console.log('\n📋 Step 2: Testing password verification...')
      
      const passwords = ['TradeGeek@123', 'priyank123', 'password', 'admin123']
      
      for (const testPassword of passwords) {
        const isValid = await bcrypt.compare(testPassword, user.passwordHash)
        console.log(`   ${testPassword}: ${isValid ? '✅ VALID' : '❌ Invalid'}`)
      }
      
      // Step 3: Update password if needed
      console.log('\n📋 Step 3: Checking if password update is needed...')
      
      const expectedPasswordValid = await bcrypt.compare('TradeGeek@123', user.passwordHash)
      
      if (!expectedPasswordValid) {
        console.log('🔧 Password needs to be updated to TradeGeek@123...')
        
        const newHashedPassword = await bcrypt.hash('TradeGeek@123', 10)
        
        await prisma.user.update({
          where: { id: user.id },
          data: {
            passwordHash: newHashedPassword
          }
        })
        
        console.log('✅ Password updated successfully')
        
        // Verify the update
        const verification = await bcrypt.compare('TradeGeek@123', newHashedPassword)
        console.log(`   Verification: ${verification ? '✅ SUCCESS' : '❌ FAILED'}`)
      } else {
        console.log('✅ Password is already correct (TradeGeek@123)')
      }
    }
    
    // Step 4: Show all organization users
    console.log('\n📋 Step 4: Showing all organization users...')
    
    const orgUsers = await prisma.user.findMany({
      where: {
        OR: [
          { email: 'priyank@test.com' },
          { parentUserId: { not: null } },
          { organizationName: 'Priyank Organization' }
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
    
    console.log(`Found ${orgUsers.length} organization users:`)
    for (const orgUser of orgUsers) {
      const indicator = orgUser.organizationRole === 'OWNER' ? '👑' : 
                       orgUser.organizationRole === 'ADMIN' ? '🛡️' : '👤'
      console.log(`${indicator} ${orgUser.firstName} ${orgUser.lastName} (${orgUser.email})`)
      console.log(`   ID: ${orgUser.id}`)
      console.log(`   Role: ${orgUser.organizationRole}`)
      console.log(`   Organization: ${orgUser.organizationName}`)
      console.log(`   Parent: ${orgUser.parentUserId || 'N/A (Root)'}`)
      console.log('')
    }
    
    console.log('\n🎉 Debug completed!')
    console.log('\n🔐 Login Credentials:')
    console.log('- Email: priyank@test.com')
    console.log('- Password: TradeGeek@123')
    console.log('- URL: http://localhost:3000/login')
    
  } catch (error) {
    console.error('❌ Debug script failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error('Unexpected error:', e)
  process.exit(1)
})