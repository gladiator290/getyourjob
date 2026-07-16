import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { queryLLM } from '@/lib/ai/client'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Fetch user's active resume details
    const { data: profile, error: profileError } = await supabase
      .from('resume_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (profileError) {
      throw profileError
    }

    if (!profile) {
      return NextResponse.json({ error: 'No active resume profile found. Please upload a resume first.' }, { status: 400 })
    }

    // 3. Read request body parameters
    const body = await request.json()
    const { jobTitle, companyName, jobDescription, hrName } = body

    if (!jobTitle || !companyName) {
      return NextResponse.json({ error: 'Missing job title or company name.' }, { status: 400 })
    }

    // 4. Prompt the LLM to generate a highly personalized outreach email (FR-6.5)
    const systemPrompt = `You are an expert career agent. Given a user's resume summary/skills and a target job description (JD), write a highly personalized recruiter outreach email.
You MUST follow these strict requirements:
1. Subject line format: "Application for [Job Title] — [User Name]"
2. Salutation: "Hi [hr_name || 'Hiring Team'],"
3. Variable inclusion: You must extract one specific, concrete requirement or detail from the job description and reference it naturally to prove this is NOT a generic mail-merge blast.
4. Summary: Reference the user's top 2 matching skills or achievements from their profile summary.
5. Tone: Polite, brief, professional, and confident.

Respond strictly in valid JSON format matching this schema:
{
  "subject": "The generated email subject line",
  "body": "The complete email body text with paragraph newlines (\\n)"
}
Do not include markdown tags (\`\`\`json) or extra text.`

    const userPrompt = `USER PROFILE DATA:
Name: ${profile.full_name || 'Job Seeker'}
Summary: ${profile.summary_text || ''}
Skills: ${JSON.stringify(profile.skills || [])}

TARGET JOB DETAILS:
Title: ${jobTitle}
Company: ${companyName}
HR Contact Name: ${hrName || 'Hiring Team'}
Job Description:
${jobDescription || 'Not specified'}

Write the outreach email draft.`

    const draft = await queryLLM(userPrompt, systemPrompt)

    return NextResponse.json({
      success: true,
      subject: draft.subject,
      body: draft.body
    })

  } catch (error: any) {
    console.error('Compose outreach API error:', error)
    return NextResponse.json({ error: error.message || 'Failed to compose email' }, { status: 500 })
  }
}
