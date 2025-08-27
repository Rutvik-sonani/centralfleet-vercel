import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
  try {
    const { token } = params

    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required' },
        { status: 400 }
      )
    }

    // Find the verification token
    const verificationToken = await prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!verificationToken) {
      return NextResponse.json(
        { error: 'Invalid verification token' },
        { status: 404 }
      )
    }

    // Check if token has expired
    if (new Date() > verificationToken.expiresAt) {
      return NextResponse.json(
        { error: 'Verification token has expired' },
        { status: 400 }
      )
    }

    // Check if token has already been used
    if (verificationToken.isUsed) {
      return NextResponse.json(
        { error: 'Verification token has already been used' },
        { status: 400 }
      )
    }

    // Return user information for password setup
    return NextResponse.json({
      success: true,
      user: {
        id: verificationToken.user.id,
        email: verificationToken.user.email,
        firstName: verificationToken.user.firstName,
        lastName: verificationToken.user.lastName,
        company: verificationToken.user.company,
        isEmailVerified: verificationToken.user.isEmailVerified
      },
      token: token
    }, { status: 200 })

  } catch (error) {
    console.error('Email verification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}