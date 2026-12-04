import { NextResponse } from 'next/server'
import { requireAdmin, adminErrorResponse } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    await requireAdmin()

    const { ids } = await request.json()
    if (!Array.isArray(ids) || ids.length === 0 || ids.some((id: unknown) => typeof id !== 'string')) {
      return NextResponse.json({ error: 'No valid IDs provided' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const { error: answersError } = await supabase.from('session_answers').delete().in('question_id', ids)
    if (answersError) {
      return NextResponse.json({ error: 'Failed to remove the questions’ answer history' }, { status: 500 })
    }

    const { error } = await supabase.from('questions').delete().in('id', ids)
    if (error) return NextResponse.json({ error: 'Failed to delete questions' }, { status: 500 })

    return NextResponse.json({ deleted: ids.length })
  } catch (err) {
    return adminErrorResponse(err)
  }
}
