import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { queryLLM } from '@/lib/ai/client'
import { evaluateATSScore, ATSScoreBreakdown } from '@/lib/ai/ats-scorer'

export const dynamic = 'force-dynamic'

// Helper to run LLM rewrite
async function getLLMTailoredRewrite(
  resumeProfile: any,
  targetJD: string,
  focusArea?: string
): Promise<any> {
  const systemPrompt = `You are a professional ATS resume optimizer. Your task is to rewrite a user's resume summary, experience bullets, and skills to target a specific job description (JD).
You must follow these strict guardrails:
1. NEVER fabricate experiences, titles, companies, dates, or credentials.
2. Optimize phrasing using the Action Verb + Outcome structure ("Built X, resulting in Y").
3. For any missing metrics or outcome details, leave an explicit bracketed placeholder like "[X]%" or "[Y] hours saved" so the user can fill them in with real numbers — NEVER invent numbers.
4. Group skills logically into categories.

Respond strictly in valid JSON format matching this schema:
{
  "summary": "2-3 lines role-targeted summary",
  "experience_items": [
    {
      "title": "Job title",
      "company": "Company name",
      "description": "Rewritten bullet points separated by newlines (\\n)"
    }
  ],
  "skills_grouped": {
    "CategoryName1": ["Skill1", "Skill2"],
    "CategoryName2": ["Skill3"]
  }
}
Do not include markdown tags (\`\`\`json) or extra text.`

  const userPrompt = `ORIGINAL RESUME DATA:
Summary: ${resumeProfile.summary_text || ''}
Skills: ${JSON.stringify(resumeProfile.skills)}
Experience: ${JSON.stringify(resumeProfile.experience_items || [])}

TARGET JOB DESCRIPTION:
${targetJD}

${focusArea ? `FOCUS REWRITE DIRECTION: ${focusArea}` : ''}
Generate the tailored JSON rewrite.`

  // Execute optimization query using queryLLM helper
  const result = await queryLLM(userPrompt, systemPrompt)
  return result
}

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Fetch active resume profile
    const { data: rawProfile, error: profileError } = await supabase
      .from('resume_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (profileError) {
      throw profileError
    }

    if (!rawProfile) {
      return NextResponse.json({ error: 'No active resume profile found. Please upload a resume first.' }, { status: 400 })
    }

    // 3. Read request body
    const body = await request.json()
    const { targetJD, targetScore } = body

    if (!targetJD) {
      return NextResponse.json({ error: 'Missing target job description.' }, { status: 400 })
    }

    // Get original evaluation score
    const initialScore = evaluateATSScore(rawProfile, targetJD)

    // 4. Run first optimization pass
    let tailoredData = await getLLMTailoredRewrite(rawProfile, targetJD)

    // Merge tailored results back to profile format to calculate new score
    let tempProfile = {
      ...rawProfile,
      summary_text: tailoredData.summary || rawProfile.summary_text,
      skills: Object.values(tailoredData.skills_grouped || {}).flat() as string[],
      experience_items: (tailoredData.experience_items || []).map((exp: any, idx: number) => ({
        ...rawProfile.experience_items?.[idx],
        ...exp
      }))
    }

    let currentScore = evaluateATSScore(tempProfile, targetJD)

    const iterations = [
      { pass: 1, score: currentScore }
    ]

    // 5. Score Setter Iteration Mode (FR-7.7)
    // Run an additional pass targeting weak sections if targetScore is set and not reached
    const requestedTarget = Number(targetScore) || 0
    if (requestedTarget > 0 && currentScore.overall < requestedTarget) {
      // Find weak areas: lowest score of keywordMatch, quantifiedImpact
      let focusDirection = ''
      if (currentScore.keywordMatch < currentScore.quantifiedImpact) {
        focusDirection = 'Surface and align more keyword requirements from the job description inside the summary and experience items.'
      } else {
        focusDirection = 'Increase the density of action verb achievements and use more metric placeholders like "[X]%" or "[Y] scale" to quantify the impact.'
      }

      // Pass 2 rewrite
      const refinedData = await getLLMTailoredRewrite(tempProfile, targetJD, focusDirection)
      
      tempProfile = {
        ...tempProfile,
        summary_text: refinedData.summary || tempProfile.summary_text,
        skills: Object.values(refinedData.skills_grouped || {}).flat() as string[],
        experience_items: (refinedData.experience_items || []).map((exp: any, idx: number) => ({
          ...tempProfile.experience_items?.[idx],
          ...exp
        }))
      }

      currentScore = evaluateATSScore(tempProfile, targetJD)
      iterations.push({ pass: 2, score: currentScore })
      tailoredData = refinedData
    }

    // 6. Post-rewrite Guardrail Check (FR-7.4)
    // Compare new skills list to original resume skills to find flagged/fabricated additions
    const originalSkills = new Set((rawProfile.skills || []).map((s: string) => s.toLowerCase()))
    const newSkills = Object.values(tailoredData.skills_grouped || {}).flat() as string[]
    const flaggedSkills = newSkills.filter((s: string) => !originalSkills.has(s.toLowerCase()))

    // Track usage counter
    const { trackUsage } = require('@/lib/supabase/usage')
    await trackUsage(supabase, user.id, 'resume_rewrites')

    return NextResponse.json({
      success: true,
      initialScore,
      finalScore: currentScore,
      iterations,
      tailoredResume: {
        summary: tailoredData.summary,
        skills_grouped: tailoredData.skills_grouped,
        experience_items: tailoredData.experience_items
      },
      flaggedSkills // To let the user review additions
    })

  } catch (error: any) {
    console.error('Resume Tailor API error:', error)
    return NextResponse.json({ error: error.message || 'Failed to tailor resume' }, { status: 500 })
  }
}
