import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const userId = parseInt(id, 10)
    if (Number.isNaN(userId)) {
      return NextResponse.json({ success: false, error: 'Invalid user ID' }, { status: 400 })
    }

    const body = await request.json()
    const password = String(body?.password ?? '')

    if (!password || password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, deletedAt: true },
    })

    if (!user || user.deletedAt) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    if (user.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Cannot update admin user password' },
        { status: 403 }
      )
    }

    const hashed = await bcrypt.hash(password, 10)

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashed },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating user password:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

