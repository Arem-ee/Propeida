import { NextResponse } from 'next/server'
import { requireAdmin, adminErrorResponse } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@supabase/supabase-js'
import Papa from 'papaparse'

async function getLookups() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const [examsRes, subjectsRes] = await Promise.all([
    supabase.from('exams').select('id, slug'),
    supabase.from('subjects').select('id, slug'),
  ])
  return {
    examMap: new Map((examsRes.data ?? []).map((e) => [e.slug, e.id])),
    subjectMap: new Map((subjectsRes.data ?? []).map((s) => [s.slug, s.id])),
  }
}

const MAX_FILES = 10
const MAX_FILE_BYTES = 2 * 1024 * 1024 // 2 MB
const MAX_ROWS_PER_FILE = 2000

export async function POST(request: Request) {
  try {
    try {
      await requireAdmin()
    } catch (err) {
      return adminErrorResponse(err)
    }
    const supabase = createAdminClient()

    const formData = await request.formData()
    const files = formData.getAll('files').filter((part): part is File => part instanceof File)
    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }
    if (files.length > MAX_FILES) {
      return NextResponse.json({ error: `Too many files (max ${MAX_FILES})` }, { status: 413 })
    }

    const { examMap, subjectMap } = await getLookups()
    const allInsertErrors: string[] = []
    let totalInserted = 0

    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        allInsertErrors.push(`[${file.name}] File too large (max 2 MB)`)
        continue
      }

      const text = await file.text()

      const parsed = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
      })

      if (parsed.data.length > MAX_ROWS_PER_FILE) {
        allInsertErrors.push(`[${file.name}] Too many rows (max ${MAX_ROWS_PER_FILE})`)
        continue
      }

      if (parsed.errors.length > 0) {
        allInsertErrors.push(`[${file.name}] Parse error: ${parsed.errors[0]!.message}`)
        continue
      }

      const inserts: Record<string, unknown>[] = []
      let fileErrorCount = 0

      for (let i = 0; i < parsed.data.length; i++) {
        const row = parsed.data[i]!
        const examSlug = (row.exam_slug ?? '').trim()
        const subjectSlug = (row.subject_slug ?? '').trim()
        const correctAnswer = (row.correct_answer ?? '').trim().toLowerCase()
        const diff = (row.difficulty ?? '').trim().toLowerCase()

        if (examSlug === 'post-utme') {
          allInsertErrors.push(`[${file.name}:${i + 2}] "post-utme" has been renamed — use "unilorin-post-utme"`)
          fileErrorCount++
          continue
        }
        if (!examSlug || !examMap.has(examSlug)) {
          allInsertErrors.push(`[${file.name}:${i + 2}] invalid exam_slug "${examSlug}"`)
          fileErrorCount++
          continue
        }
        if (!subjectSlug || !subjectMap.has(subjectSlug)) {
          allInsertErrors.push(`[${file.name}:${i + 2}] invalid subject_slug "${subjectSlug}"`)
          fileErrorCount++
          continue
        }
        if (!['a', 'b', 'c', 'd', 'e'].includes(correctAnswer)) {
          allInsertErrors.push(`[${file.name}:${i + 2}] correct_answer must be a/b/c/d/e`)
          fileErrorCount++
          continue
        }
        if (!row.question_text?.trim()) {
          allInsertErrors.push(`[${file.name}:${i + 2}] question_text is required`)
          fileErrorCount++
          continue
        }
        if (!row.option_a?.trim() || !row.option_b?.trim() || !row.option_c?.trim() || !row.option_d?.trim()) {
          allInsertErrors.push(`[${file.name}:${i + 2}] options a, b, c and d are required`)
          fileErrorCount++
          continue
        }
        if (!['easy', 'medium', 'hard'].includes(diff)) {
          allInsertErrors.push(`[${file.name}:${i + 2}] difficulty must be easy/medium/hard`)
          fileErrorCount++
          continue
        }
        if (!row.explanation?.trim()) {
          allInsertErrors.push(`[${file.name}:${i + 2}] explanation is required`)
          fileErrorCount++
          continue
        }
        const level = (row.cognitive_level ?? '').trim().toLowerCase()
        if (level && !['remember', 'understand', 'apply', 'analyze'].includes(level)) {
          allInsertErrors.push(`[${file.name}:${i + 2}] cognitive_level must be remember/understand/apply/analyze`)
          fileErrorCount++
          continue
        }

        const uploadOptions = [
          { key: 'a', text: row.option_a?.trim() ?? '' },
          { key: 'b', text: row.option_b?.trim() ?? '' },
          { key: 'c', text: row.option_c?.trim() ?? '' },
          { key: 'd', text: row.option_d?.trim() ?? '' },
        ]
        const optionE = row.option_e?.trim() ?? ''
        if (optionE) uploadOptions.push({ key: 'e', text: optionE })
        if (correctAnswer === 'e' && !optionE) {
          allInsertErrors.push(`[${file.name}:${i + 2}] correct_answer e needs option_e`)
          fileErrorCount++
          continue
        }
        inserts.push({
          exam_id: examMap.get(examSlug),
          subject_id: subjectMap.get(subjectSlug),
          question_text: row.question_text?.trim() ?? '',
          options: uploadOptions,
          correct_answer: correctAnswer,
          explanation: row.explanation.trim(),
          difficulty: diff,
          cognitive_level: level || null,
          source: row.source?.trim() || 'csv_upload',
        })
      }

      if (inserts.length > 0) {
        const { error } = await supabase.from('questions').insert(inserts)
        if (error) {
          allInsertErrors.push(`[${file.name}] DB insert error: database operation failed`)
        } else {
          totalInserted += inserts.length
        }
      }

      if (fileErrorCount > 0) {
        allInsertErrors.push(`[${file.name}] ${fileErrorCount} row(s) skipped due to validation errors`)
      }
    }

    return NextResponse.json({ inserted: totalInserted, errors: allInsertErrors })
  } catch {
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
