import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { decrypt } from '@/lib/encryption'
import { Job, SearchFilters } from '@/lib/adapters/types'
import { RemotiveAdapter } from '@/lib/adapters/remotive'
import { AdzunaAdapter } from '@/lib/adapters/adzuna'
import { areJobsDuplicate, calculateMatchScore } from '@/lib/adapters/match-score'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Fetch user's resume profile
    const { data: rawProfile, error: profileError } = await supabase
      .from('resume_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (profileError) {
      throw profileError
    }

    if (!rawProfile) {
      return NextResponse.json({ 
        error: 'No active resume profile found. Please upload and parse your resume first.' 
      }, { status: 400 })
    }

    // Decrypt profile PII for match scoring
    const profile = {
      skills: rawProfile.skills || [],
      job_titles: rawProfile.job_titles || [],
      total_experience_years: Number(rawProfile.total_experience_years) || 0,
      location: decrypt(rawProfile.location || '')
    }

    // 3. Read search query overrides from request body (optional)
    const body = await request.json().catch(() => ({}))
    const searchOverride = body.query ? String(body.query).trim() : ''

    // 4. Construct search queries (variants)
    // If user typed a search query, use it. Otherwise, generate queries from resume.
    const queries: string[] = []
    
    if (searchOverride) {
      queries.push(searchOverride)
    } else {
      const primaryTitle = profile.job_titles?.[0]?.title || ''
      const topSkills = profile.skills.slice(0, 2).join(' ')
      
      if (primaryTitle) {
        queries.push(primaryTitle) // Variant 4: Broad title alone
        if (topSkills) {
          queries.push(`${primaryTitle} ${topSkills}`) // Variant 1: Title + top skills
        }
      } else if (profile.skills.length > 0) {
        queries.push(profile.skills.slice(0, 3).join(' '))
      } else {
        queries.push('software engineer') // Safe fallback
      }
    }

    // De-duplicate query strings and limit to first 2 to stay within rate limits and maintain low latency
    const dedupledQueries = Array.from(new Set(queries)).slice(0, 2)

    // 5. Fire search parallel requests to all adapters
    const adapters = [new RemotiveAdapter(), new AdzunaAdapter()]
    const allResults: Job[] = []

    const searchPromises = dedupledQueries.flatMap(q => 
      adapters.map(adapter => 
        adapter.search(q, {}).catch(err => {
          console.error(`Adapter ${adapter.name} search failed for query "${q}":`, err)
          return []
        })
      )
    )

    const searchResponses = await Promise.allSettled(searchPromises)

    searchResponses.forEach(res => {
      if (res.status === 'fulfilled' && res.value) {
        allResults.push(...res.value)
      }
    })

    // 6. Merge & de-duplicate listings
    const uniqueJobs: Job[] = []

    for (const job of allResults) {
      const isDuplicate = uniqueJobs.some(existingJob => areJobsDuplicate(existingJob, job))
      if (!isDuplicate) {
        uniqueJobs.push(job)
      } else {
        // If it is a duplicate, check if the new job has salary information and the existing doesn't.
        // If so, replace the existing job with this one to maintain more complete data.
        const dupIdx = uniqueJobs.findIndex(existingJob => areJobsDuplicate(existingJob, job))
        if (dupIdx !== -1 && job.salary_disclosed && !uniqueJobs[dupIdx].salary_disclosed) {
          uniqueJobs[dupIdx] = job
        }
      }
    }

    // 7. Calculate match score for each job
    const jobsWithScores = uniqueJobs.map(job => {
      const score = calculateMatchScore(job, profile)
      return {
        ...job,
        match_score: score
      }
    })

    // 8. Cache / Upsert jobs in the shared job_listings table in Supabase
    // We filter out match_score since it's computed dynamically and not in the DB schema
    const dbPayload = jobsWithScores.map(job => {
      const { match_score, ...rest } = job
      return {
        ...rest,
        // Set default dates if null
        posted_date: job.posted_date || new Date().toISOString().split('T')[0]
      }
    })

    if (dbPayload.length > 0) {
      // Upsert in batches of 50 to avoid payload constraints
      const batchSize = 50
      for (let i = 0; i < dbPayload.length; i += batchSize) {
        const batch = dbPayload.slice(i, i + batchSize)
        const { error: upsertError } = await supabase
          .from('job_listings')
          .upsert(batch, { onConflict: 'source,source_job_id' })
        
        if (upsertError) {
          console.error('Failed to cache job listings to Supabase:', upsertError)
        }
      }
    }

    // Sort by match_score descending by default
    const sortedJobs = jobsWithScores.sort((a, b) => (b.match_score || 0) - (a.match_score || 0))

    // Track usage counter
    const { trackUsage } = require('@/lib/supabase/usage')
    await trackUsage(supabase, user.id, 'jobs_refreshed')

    return NextResponse.json({
      success: true,
      jobs: sortedJobs
    })

  } catch (error: any) {
    console.error('Job search API error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
