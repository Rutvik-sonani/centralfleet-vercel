import { NextRequest, NextResponse } from 'next/server'
import { createUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    // Create test user that matches your JWT token
    const user = await createUser({
      email: 'yirof17735@iridales.com',
      password: 'password123',
      firstName: 'Fahim',
      lastName: 'San',
      company: 'Test Company',
      role: 'customer'
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Failed to create test user - user might already exist' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Test user created successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        company: user.company,
        role: user.role
      }
    })

  } catch (error) {
    console.error('Create test user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}