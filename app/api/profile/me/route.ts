import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    // Get auth token from cookies
    const authToken = request.cookies.get('auth-token')?.value
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Extract user info from the existing auth system
    let userEmail: string
    
    try {
      // Mock JWT decode - in production use proper JWT library
      const payload = JSON.parse(atob(authToken.split('.')[1]))
      userEmail = payload.email
    } catch (jwtError) {
      console.error('JWT Error:', jwtError)
      return NextResponse.json(
        { error: 'Invalid authentication token' },
        { status: 401 }
      )
    }

    // Get user from database
    const userResult = await pool.query(
      `SELECT id, email, first_name as "firstName", last_name as "lastName", company, role, created_at, updated_at
       FROM users WHERE email = $1`,
      [userEmail]
    )

    if (userResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const user = userResult.rows[0]

    return NextResponse.json({
      success: true,
      user: user
    })

  } catch (error) {
    console.error('Get user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}