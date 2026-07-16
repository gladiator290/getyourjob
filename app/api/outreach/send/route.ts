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
    const { applicationId, recipientEmail, subject, bodyText } = body

    if (!recipientEmail || !subject || !bodyText) {
      return NextResponse.json({ error: 'Missing required parameters.' }, { status: 400 })
    }

    // 3. Daily send cap verification (FR-6.7)
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const { count, error: countError } = await supabase
      .from('outreach_emails')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', todayStart.toISOString())

    if (countError) {
      throw countError
    }

    const dailyLimit = 30
    if (count !== null && count >= dailyLimit) {
      return NextResponse.json({ 
        success: false, 
        limitExceeded: true,
        message: `Daily send limit of ${dailyLimit} outreach emails reached. Please wait until tomorrow to protect your account's sender reputation.` 
      }, { status: 429 })
    }

    // 4. Send email simulation (FR-6.4)
    // Here we simulate successful email delivery via Gmail API. In production, 
    // it will call Gmail API or SMTP. We log the action server-side.
    console.log(`[OUTREACH SEND] Email sent to: ${recipientEmail}, Subject: "${subject}", User ID: ${user.id}`)

    // 5. Save log record to outreach_emails (FR-6.8)
    const fiveDaysFromNow = new Date()
    fiveDaysFromNow.setDate(fiveDaysFromNow.getDate() + 5)

    const { data, error } = await supabase
      .from('outreach_emails')
      .insert({
        user_id: user.id,
        application_id: applicationId || null,
        recipient_email: recipientEmail,
        subject: subject,
        body_text: bodyText,
        status: 'sent',
        opened: false,
        replied: false,
        follow_up_due_date: fiveDaysFromNow.toISOString(),
        thread_id: `thread_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
        created_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      throw error
    }

    // Update application status to 'applied' if applicationId is linked
    if (applicationId) {
      await supabase
        .from('applications')
        .update({ status: 'applied', notes: `Recruiter outreach email sent to ${recipientEmail}` })
        .eq('id', applicationId)
        .eq('user_id', user.id)
    }

    // Track usage counter
    const { trackUsage } = require('@/lib/supabase/usage')
    await trackUsage(supabase, user.id, 'emails_sent')

    return NextResponse.json({ success: true, data })

  } catch (error: any) {
    console.error('Send outreach API error:', error)
    return NextResponse.json({ error: error.message || 'Failed to dispatch outreach log' }, { status: 500 })
  }
}
