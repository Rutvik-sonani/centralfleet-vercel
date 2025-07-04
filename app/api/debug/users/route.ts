import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        company: true,
        role: true,
        createdAt: true
      },
      orderBy: {
        id: 'asc'
      }
    })

    return NextResponse.json({
      success: true,
      count: users.length,
      users
    })
  } catch (error) {
    console.error('Debug users error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}