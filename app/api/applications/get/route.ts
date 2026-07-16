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

    // 2. Fetch applications with job details
    const { data: applications, error } = await supabase
      .from('applications')
      .select(`
        *,
        job_listings (
          title,
          company,
          location,
          source,
          apply_url
        )
      `)
      .eq('user_id', user.id)
      .order('date_applied', { ascending: false })

    if (error) {
      throw error
    }

    // 3. Mask passwords by default in responses
    const sanitizedApplications = (applications || []).map(app => {
      const hasPassword = !!app.password_encrypted
      return {
        ...app,
        password_encrypted: hasPassword ? '••••••••' : null,
        has_password: hasPassword
      }
    })

    return NextResponse.json({ success: true, data: sanitizedApplications })

  } catch (error: any) {
    console.error('Fetch applications error:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch applications' }, { status: 500 })
  }
}
