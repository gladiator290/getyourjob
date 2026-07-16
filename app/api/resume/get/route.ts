import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { decrypt } from '@/lib/encryption'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Fetch active resume profile
    const { data: profile, error } = await supabase
      .from('resume_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error) {
      throw error
    }

    if (!profile) {
      return NextResponse.json({ data: null })
    }

    // 3. Decrypt PII fields
    const decryptedProfile = {
      ...profile,
      raw_text: decrypt(profile.raw_text || ''),
      full_name: decrypt(profile.full_name || ''),
      email: decrypt(profile.email || ''),
      phone: decrypt(profile.phone || ''),
      summary_text: decrypt(profile.summary_text || '')
    }

    return NextResponse.json({ data: decryptedProfile })

  } catch (error: any) {
    console.error('Fetch resume profile error:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch profile' }, { status: 500 })
  }
}
