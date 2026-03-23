import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { deleteQuote } from '@/lib/admin/quotes'

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const ids = Array.isArray(body?.ids) ? body.ids.map((id: unknown) => Number(id)).filter((id: number) => !Number.isNaN(id)) : []

    if (ids.length === 0) {
      return NextResponse.json({ success: false, error: 'ids[] is required' }, { status: 400 })
    }

    const { user } = await getAuth()
    const actorId = user?.id ? parseInt(String(user.id), 10) : undefined

    let deletedCount = 0
    for (const id of ids) {
      const deleted = await deleteQuote(id, actorId)
      if (deleted) deletedCount++
    }

    return NextResponse.json({ success: true, deleted_quotes: deletedCount })
  } catch (error) {
    console.error('Bulk delete quotes error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
