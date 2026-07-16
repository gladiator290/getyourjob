import { Job, JobSource, SearchFilters } from './types'

export class AdzunaAdapter implements JobSource {
  name = 'adzuna'
  supportsDirectApply = false

  async search(query: string, filters: SearchFilters): Promise<Job[]> {
    const appId = process.env.ADZUNA_APP_ID
    const appKey = process.env.ADZUNA_APP_KEY

    if (!appId || !appKey) {
      console.warn('Adzuna API credentials (ADZUNA_APP_ID/ADZUNA_APP_KEY) are not set. Adzuna search skipped.')
      return []
    }

    try {
      // Default to India country search 'in', or US/GB. Let's default to 'in' per BRD Chapter 4.2
      const country = 'in'
      const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${appId}&app_key=${appKey}&what=${encodeURIComponent(query)}&results_per_page=20`

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      })

      if (!response.ok) {
        console.error(`Adzuna API responded with status: ${response.status}`)
        return []
      }

      const data = await response.json()
      if (!data.results || !Array.isArray(data.results)) {
        return []
      }

      return data.results.map((job: any) => {
        // Guess remote type
        let remoteType: Job['remote_type'] = 'onsite'
        const titleLower = (job.title || '').toLowerCase()
        const descLower = (job.description || '').toLowerCase()
        const locationLower = (job.location?.display_name || '').toLowerCase()

        if (titleLower.includes('remote') || descLower.includes('work from home') || locationLower.includes('remote')) {
          remoteType = 'remote'
        } else if (titleLower.includes('hybrid') || descLower.includes('hybrid') || locationLower.includes('hybrid')) {
          remoteType = 'hybrid'
        }

        // Guess job type
        let jobType: Job['job_type'] = 'full_time'
        if (job.contract_time === 'part_time') {
          jobType = 'part_time'
        }

        // Parse experience years if present in text
        let expMin: number | null = null
        let expMax: number | null = null
        const cleanDesc = (job.description || '').replace(/<\/?[^>]+(>|$)/g, "").trim()
        if (cleanDesc) {
          const expMatch = cleanDesc.match(/(\d+)\+?\s*(?:-\s*(\d+))?\s*years?\s*(?:of)?\s*experience/i)
          if (expMatch) {
            expMin = parseInt(expMatch[1])
            if (expMatch[2]) {
              expMax = parseInt(expMatch[2])
            }
          }
        }

        return {
          source: 'adzuna',
          source_job_id: String(job.id),
          title: job.title,
          company: job.company?.display_name || 'Unknown Company',
          location: job.location?.display_name || 'India',
          remote_type: remoteType,
          salary_min: job.salary_min ? Number(job.salary_min) : null,
          salary_max: job.salary_max ? Number(job.salary_max) : null,
          salary_disclosed: !!(job.salary_min || job.salary_max),
          experience_min_years: expMin,
          experience_max_years: expMax,
          job_type: jobType,
          posted_date: job.created ? job.created.split('T')[0] : null,
          apply_url: job.redirect_url,
          description_text: cleanDesc,
          is_active: true
        }
      })

    } catch (error) {
      console.error('AdzunaAdapter search error:', error)
      return []
    }
  }
}
