import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Read request body
    const body = await request.json()
    const {
      resume_profile_id,
      version_label,
      content, // JSON object or string
      ats_score,
      target_score,
      iterations_used
    } = body

    if (!resume_profile_id || !content) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
    }

    // Serialize content if it is a JSON object
    const contentString = typeof content === 'object' ? JSON.stringify(content) : String(content)

    // 3. Save to database
    const { data, error } = await supabase
      .from('resume_versions')
      .insert({
        resume_profile_id,
        version_label: version_label || 'Tailored Version',
        content: contentString,
        ats_score: ats_score ? Number(ats_score) : null,
        target_score: target_score ? Number(target_score) : null,
        iterations_used: iterations_used ? Number(iterations_used) : 0,
        created_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      throw error
    }

    return NextResponse.json({ success: true, data })

  } catch (error: any) {
    console.error('Save resume version error:', error)
    return NextResponse.json({ error: error.message || 'Failed to save resume version' }, { status: 500 })
  }
}
