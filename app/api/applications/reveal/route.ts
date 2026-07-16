import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { decrypt } from '@/lib/encryption'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Read parameters
    const body = await request.json()
    const { applicationId, password } = body

    if (!applicationId || !password) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
    }

    // 3. Re-authenticate user by verifying their password (FR-5.2)
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: password
    })

    if (verifyError) {
      return NextResponse.json({ error: 'Invalid password. Re-authentication failed.' }, { status: 403 })
    }

    // 4. Retrieve application details
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('password_encrypted, portal_name')
      .eq('id', applicationId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (appError || !application) {
      return NextResponse.json({ error: 'Application record not found' }, { status: 404 })
    }

    if (!application.password_encrypted) {
      return NextResponse.json({ password_plaintext: '' })
    }

    // 5. Decrypt password
    const decrypted = decrypt(application.password_encrypted)

    // 6. Log the reveal event in standard audit logs (FR-5.2)
    console.log(`[AUDIT LOG] Password revealed for Application ID: ${applicationId}, Portal: ${application.portal_name}, User ID: ${user.id}, Timestamp: ${new Date().toISOString()}`)

    return NextResponse.json({ success: true, password_plaintext: decrypted })

  } catch (error: any) {
    console.error('Password reveal error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
