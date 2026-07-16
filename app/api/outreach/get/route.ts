import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Query outreach logs joined with application listings
    const { data, error } = await supabase
      .from('outreach_emails')
      .select(`
        *,
        applications (
          id,
          job_listings (
            title,
            company,
            description_text
          )
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      throw error
    }

    return NextResponse.json({ success: true, data })

  } catch (error: any) {
    console.error('Fetch outreach logs error:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch logs' }, { status: 500 })
  }
}
