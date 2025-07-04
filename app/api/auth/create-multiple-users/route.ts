import { NextRequest, NextResponse } from 'next/server'
import { createUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const testUsers = [
      {
        email: 'fahim@gmail.com',
        password: 'password123',
        firstName: 'Fahim',
        lastName: 'San',
        company: 'Test Company',
        role: 'customer' as const
      },
      {
        email: 'yirof17735@iridales.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
        company: 'Test Company',
        role: 'customer' as const
      },
      {
        email: 'user9@test.com',
        password: 'password123',
        firstName: 'User',
        lastName: 'Nine',
        company: 'Test Company',
        role: 'customer' as const
      },
      {
        email: 'admin@centralfleet.com',
        password: 'admin123',
        firstName: 'Admin',
        lastName: 'User',
        company: 'Central Fleet',
        role: 'admin' as const
      }
    ]

    const results = []
    
    for (const userData of testUsers) {
      try {
        const user = await createUser(userData)
        
        if (user) {
          results.push({
            success: true,
            user: {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              company: user.company,
              role: user.role
            }
          })
        } else {
          results.push({
            success: false,
            email: userData.email,
            error: 'Failed to create user - might already exist'
          })
        }
      } catch (error) {
        results.push({
          success: false,
          email: userData.email,
          error: error.message
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Test users creation completed',
      results
    })

  } catch (error) {
    console.error('Create multiple test users error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}