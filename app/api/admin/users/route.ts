import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    console.log('Admin Users API: Request received')
    
    // Get authenticated admin user
    const { user } = await getAuth()
    console.log('Admin Users API: Auth result:', user ? { id: user.id, email: user.email, role: user.role } : 'No user')

    if (!user) {
      console.log('Admin Users API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (user.role !== 'ADMIN') {
      console.log('Admin Users API: Access denied - user is not admin')
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    console.log('Admin Users API: Search params:', { search, limit, offset })

    // Build search condition
    const searchCondition = search.trim() ? {
      OR: [
        {
          email: {
            contains: search,
            mode: 'insensitive' as const
          }
        },
        {
          firstName: {
            contains: search,
            mode: 'insensitive' as const
          }
        },
        {
          lastName: {
            contains: search,
            mode: 'insensitive' as const
          }
        },
        {
          company: {
            contains: search,
            mode: 'insensitive' as const
          }
        },
        {
          phone: {
            contains: search,
            mode: 'insensitive' as const
          }
        }
      ]
    } : {}

    // Get users: only customer parent accounts (no admins, no org sub-users)
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: {
          AND: [
            searchCondition,
            {
              role: 'CUSTOMER',
            },
            {
              parentUserId: null,
            }
          ]
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          company: true,
          role: true,
          createdAt: true,
          _count: {
            select: {
              quotes: true,
              orders: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: limit,
        skip: offset
      }),
      prisma.user.count({
        where: {
          AND: [
            searchCondition,
            {
              role: 'CUSTOMER',
            },
            {
              parentUserId: null,
            }
          ]
        }
      })
    ])

    console.log('Admin Users API: Found', users.length, 'users out of', total, 'total')

    // Format users for response
    const formattedUsers = users.map(user => ({
      id: user.id,
      email: user.email,
      name: `${user.firstName} ${user.lastName}`.trim() || '',
      phone: user.phone || '',
      company_name: user.company || '',
      role: user.role,
      created_at: user.createdAt,
      quotes_count: user._count.quotes,
      orders_count: user._count.orders
    }))

    return NextResponse.json({
      success: true,
      users: formattedUsers,
      total,
      limit,
      offset
    })
  } catch (error) {
    console.error('Admin Users API error:', error)
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    )
  }
}