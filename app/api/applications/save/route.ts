import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { encrypt } from '@/lib/encryption'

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
      id, // If updating
      job_id,
      title,
      company,
      date_applied,
      status, // applied | interview | rejected | offer | saved | Applied — pending confirmation
      portal_name,
      login_id_used,
      password_plaintext,
      application_link,
      source,
      applied_tier, // 'A' | 'B'
      notes
    } = body

    let resolvedJobId = job_id || null

    // If job_id is missing but company and title are provided, create a manual listing entry (FR-5.7)
    if (!resolvedJobId && title && company) {
      const { data: newJob, error: jobError } = await supabase
        .from('job_listings')
        .insert({
          source: source || 'manual',
          source_job_id: `manual_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
          title,
          company,
          location: portal_name || 'Manual Entry',
          apply_url: application_link || 'http://localhost',
          is_active: false
        })
        .select()
        .single()

      if (jobError) {
        throw jobError
      }
      resolvedJobId = newJob.id
    }

    // 3. Prepare payload
    const payload: any = {
      user_id: user.id,
      job_id: resolvedJobId,
      status: status || 'applied',
      portal_name: portal_name || null,
      login_id_used: login_id_used || null,
      application_link: application_link || null,
      source: source || null,
      applied_tier: applied_tier || null,
      notes: notes || null
    }

    if (date_applied) {
      payload.date_applied = new Date(date_applied).toISOString()
    }

    // Encrypt password if provided
    if (password_plaintext !== undefined) {
      payload.password_encrypted = password_plaintext ? encrypt(password_plaintext) : null
    }

    // 4. Upsert or update
    let result
    if (id) {
      result = await supabase
        .from('applications')
        .update(payload)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
    } else {
      result = await supabase
        .from('applications')
        .insert({
          ...payload,
          date_applied: payload.date_applied || new Date().toISOString(),
          created_at: new Date().toISOString()
        })
        .select()
    }

    if (result.error) {
      throw result.error
    }

    // Track usage counter on new inserts
    if (!id) {
      const { trackUsage } = require('@/lib/supabase/usage')
      await trackUsage(supabase, user.id, 'applies_tracked')
    }

    return NextResponse.json({ success: true, data: result.data?.[0] })

  } catch (error: any) {
    console.error('Save application error:', error)
    return NextResponse.json({ error: error.message || 'Failed to save application record' }, { status: 500 })
  }
}
