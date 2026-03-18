import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const idsRaw = Array.isArray(body?.ids) ? body.ids : []
    const ids = idsRaw.map((x: any) => parseInt(String(x), 10)).filter((n: number) => !Number.isNaN(n))
    if (ids.length === 0) {
      return NextResponse.json({ success: false, error: 'ids[] is required' }, { status: 400 })
    }

    const { user } = await getAuth()
    const deletedById = user?.id ? parseInt(String(user.id), 10) : undefined
    const deletedByIdVal = Number.isNaN(deletedById as number) ? null : (deletedById as number)
    const now = new Date()

    // Include organization sub-users as well.
    const orgUsers = await prisma.user.findMany({
      where: { parentUserId: { in: ids }, deletedAt: null } as any,
      select: { id: true },
    })
    const allIds = Array.from(new Set([...ids, ...orgUsers.map((u) => u.id)]))

    const res = await prisma.user.updateMany({
      where: { id: { in: allIds }, deletedAt: null } as any,
      data: { deletedAt: now, deletedById: deletedByIdVal } as any,
    })

    return NextResponse.json({ success: true, deleted_users: res.count })
  } catch (error) {
    console.error('Bulk delete customers error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

