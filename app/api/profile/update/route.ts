import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function PUT(request: NextRequest) {
  try {
    const { 
      firstName, 
      lastName, 
      company, 
      phone, 
      address, 
      city, 
      province, 
      postalCode, 
      businessType, 
      taxId 
    } = await request.json()

    // Get auth token from cookies (matching your existing auth system)
    const authToken = request.cookies.get('auth-token')?.value
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // For demo purposes, we'll extract user info from the existing auth system
    // In production, you would decode the JWT token to get the actual user ID
    let userId: number
    let userEmail: string
    
    try {
      // Mock JWT decode - in production use proper JWT library
      const payload = JSON.parse(atob(authToken.split('.')[1]))
      userEmail = payload.email
      
      // Get user ID from database using email, or create user if doesn't exist
      let userResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [userEmail]
      )
      
      if (userResult.rows.length === 0) {
        // Create user if they don't exist (for existing JWT users)
        const insertResult = await pool.query(
          `INSERT INTO users (email, password_hash, first_name, last_name, company, role)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id`,
          [userEmail, 'temp_hash', firstName || 'User', lastName || 'Name', company || 'Company', 'customer']
        )
        userId = insertResult.rows[0].id
      } else {
        userId = userResult.rows[0].id
      }
    } catch (jwtError) {
      console.error('JWT Error:', jwtError)
      return NextResponse.json(
        { error: 'Invalid authentication token' },
        { status: 401 }
      )
    }

    // Update user in database
    const result = await pool.query(
      `UPDATE users 
       SET first_name = $1, 
           last_name = $2, 
           company = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING id, email, first_name as "firstName", last_name as "lastName", company, role`,
      [firstName, lastName, company, userId]
    )

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const updatedUser = result.rows[0]

    return NextResponse.json({
      success: true,
      user: updatedUser,
      message: 'Profile updated successfully'
    })

  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}