import { SupabaseClient } from '@supabase/supabase-js'

/**
 * Atomic helper to increment the current user's monthly usage counters (FR-9.2).
 */
export async function trackUsage(
  supabase: SupabaseClient,
  userId: string,
  counterColumn: 'resumes_parsed' | 'jobs_refreshed' | 'applies_tracked' | 'emails_sent' | 'resume_rewrites'
) {
  // Format current year-month first-of-month date e.g. "2026-07-01"
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const firstOfMonth = `${year}-${month}-01`

  try {
    const { error } = await supabase.rpc('increment_user_usage', {
      p_user_id: userId,
      p_month: firstOfMonth,
      p_column: counterColumn
    })

    if (error) {
      console.warn(`RPC increment_user_usage failed: ${error.message}. Running fallback upsert...`)
      
      // Fallback in case the migration has not been applied yet
      const { data: existing } = await supabase
        .from('usage_counters')
        .select('*')
        .eq('user_id', userId)
        .eq('month', firstOfMonth)
        .maybeSingle()

      if (existing) {
        const nextVal = (Number(existing[counterColumn]) || 0) + 1
        await supabase
          .from('usage_counters')
          .update({ [counterColumn]: nextVal })
          .eq('id', existing.id)
      } else {
        await supabase
          .from('usage_counters')
          .insert({
            user_id: userId,
            month: firstOfMonth,
            [counterColumn]: 1
          })
      }
    }
  } catch (err) {
    console.error(`Error tracking usage for ${counterColumn}:`, err)
  }
}
