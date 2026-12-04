import { NextResponse } from 'next/server'
import { requireAdmin, adminErrorResponse } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Clone a question with its misconception and topic maps, for authoring
 * variants. The copy opens directly in the edit form.
 */
export async function POST(request: Request) {
  try {
    await requireAdmin()
    const supabase = createAdminClient()
    const body = await request.json()
    const { id } = body
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Missing question id' }, { status: 400 })
    }

    const { data: question, error: qError } = await supabase
      .from('questions')
      .select('exam_id, subject_id, question_text, options, difficulty, source')
      .eq('id', id)
      .single()
    if (qError || !question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 })
    }

    // The answer key lives in question_answers; the clone gets it through
    // the same mirror trigger every other write uses.
    const { data: answer } = await supabase
      .from('question_answers')
      .select('correct_answer, explanation')
      .eq('question_id', id)
      .maybeSingle()

    // A clone without a key would grade every answer wrong.
    if (!answer?.correct_answer) {
      return NextResponse.json({ error: 'This question has no answer key to clone' }, { status: 400 })
    }

    const [{ data: mcs }, { data: topics }] = await Promise.all([
      supabase
        .from('question_misconceptions')
        .select('option_key, misconception_code, misconception_name, explanation, repair_note_id')
        .eq('question_id', id),
      supabase
        .from('question_topics')
        .select('topic_id, role')
        .eq('question_id', id),
    ])

    const { data: created, error: insertError } = await supabase
      .from('questions')
      .insert({
        exam_id: question.exam_id,
        subject_id: question.subject_id,
        question_text: question.question_text,
        options: question.options,
        correct_answer: answer.correct_answer,
        explanation: answer.explanation ?? null,
        difficulty: question.difficulty,
        source: question.source ?? 'clone',
      })
      .select('id')
      .single()
    if (insertError || !created) {
      return NextResponse.json({ error: 'Failed to clone question' }, { status: 500 })
    }

    const newId = created.id as string
    // Maps copy best-effort: the question stands alone if these fail and
    // can be re-added in the edit form.
    let mapsCopied = true
    if ((mcs ?? []).length > 0) {
      const { error: mcError } = await supabase
        .from('question_misconceptions')
        .insert((mcs ?? []).map((m) => ({ ...m, question_id: newId })))
      if (mcError) mapsCopied = false
    }
    if ((topics ?? []).length > 0) {
      const { error: topicError } = await supabase
        .from('question_topics')
        .insert((topics ?? []).map((t) => ({ ...t, question_id: newId })))
      if (topicError) mapsCopied = false
    }

    if (!mapsCopied) {
      return NextResponse.json({ success: true, id: newId, warning: 'Question cloned; some maps were not copied' })
    }

    return NextResponse.json({ success: true, id: newId })
  } catch (err) {
    return adminErrorResponse(err)
  }
}
