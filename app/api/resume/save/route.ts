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

    // 2. Read body payload
    const body = await request.json()
    const { 
      id, // If updating existing profile
      raw_text,
      full_name,
      email,
      phone,
      location,
      total_experience_years,
      skills,
      job_titles,
      education,
      certifications,
      summary_text,
      resume_file_url
    } = body

    // 3. Encrypt PII fields
    const encryptedRawText = encrypt(raw_text || '')
    const encryptedFullName = encrypt(full_name || '')
    const encryptedEmail = encrypt(email || '')
    const encryptedPhone = encrypt(phone || '')
    const encryptedSummaryText = encrypt(summary_text || '')

    const payload = {
      user_id: user.id,
      raw_text: encryptedRawText,
      full_name: encryptedFullName,
      email: encryptedEmail,
      phone: encryptedPhone,
      summary_text: encryptedSummaryText,
      location: location || null,
      total_experience_years: Number(total_experience_years) || 0,
      skills: Array.isArray(skills) ? skills : [],
      job_titles: Array.isArray(job_titles) ? job_titles : [],
      education: Array.isArray(education) ? education : [],
      certifications: Array.isArray(certifications) ? certifications : [],
      resume_file_url: resume_file_url || null,
      updated_at: new Date().toISOString()
    }

    let result
    if (id) {
      // Update existing record
      result = await supabase
        .from('resume_profiles')
        .update(payload)
        .eq('id', id)
        .eq('user_id', user.id) // Ensure security check
        .select()
    } else {
      // Check if user already has a profile. If they do, update it (we only support 1 active resume profile in v1)
      const { data: existing } = await supabase
        .from('resume_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle()

      if (existing?.id) {
        result = await supabase
          .from('resume_profiles')
          .update(payload)
          .eq('id', existing.id)
          .select()
      } else {
        result = await supabase
          .from('resume_profiles')
          .insert({
            ...payload,
            created_at: new Date().toISOString()
          })
          .select()
      }
    }

    if (result.error) {
      throw result.error
    }

    return NextResponse.json({ success: true, data: result.data?.[0] })

  } catch (error: any) {
    console.error('Save resume profile error:', error)
    return NextResponse.json({ error: error.message || 'Failed to save profile' }, { status: 500 })
  }
}
