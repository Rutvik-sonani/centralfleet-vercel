import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    console.log('Admin Users by Company API: Request received')
    
    // Get authenticated admin user
    const { user } = await getAuth()
    console.log('Admin Users by Company API: Auth result:', user ? { id: user.id, email: user.email, role: user.role } : 'No user')

    if (!user) {
      console.log('Admin Users by Company API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (user.role !== 'ADMIN') {
      console.log('Admin Users by Company API: Access denied - user is not admin')
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const companyName = searchParams.get('company')
    
    // Validate company name parameter
    if (!companyName || companyName.trim() === '') {
      return NextResponse.json(
        { error: 'Company name parameter is required' },
        { status: 400 }
      )
    }

    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const exactMatch = searchParams.get('exact') === 'true'

    console.log('Admin Users by Company API: Search params:', { 
      companyName: companyName.trim(), 
      limit, 
      offset, 
      exactMatch 
    })

    // Build search condition for company name
    const companyCondition = exactMatch 
      ? {
          company: {
            equals: companyName.trim(),
            mode: 'insensitive' as const
          }
        }
      : {
          company: {
            contains: companyName.trim(),
            mode: 'insensitive' as const
          }
        }

    // Get users by company name (excluding admins from the results)
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: {
          AND: [
            companyCondition,
            {
              role: {
                not: 'ADMIN' // Exclude admin users from search results
              }
            }
          ]
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true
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
            companyCondition,
            {
              role: {
                not: 'ADMIN'
              }
            }
          ]
        }
      })
    ])

    console.log('Admin Users by Company API: Found', users.length, 'users out of', total, 'total for company:', companyName.trim())

    // Format users for response
    const formattedUsers = users.map(user => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName}`.trim() || '',
      email: user.email
    }))

    return NextResponse.json({
      success: true,
      users: formattedUsers,
      total,
      limit,
      offset,
      search_params: {
        company: companyName.trim(),
        exact_match: exactMatch
      }
    })
  } catch (error) {
    console.error('Admin Users by Company API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
