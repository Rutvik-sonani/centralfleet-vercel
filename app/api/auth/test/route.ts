import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    console.log('Test Auth: Getting authentication...')
    const { user } = await getAuth()
    console.log('Test Auth: Result:', user)

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        message: 'No authentication found'
      })
    }

    return NextResponse.json({
      authenticated: true,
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
    console.error('Test Auth Error:', error)
    return NextResponse.json({
      authenticated: false,
      error: error.message
    }, { status: 500 })
  }
}