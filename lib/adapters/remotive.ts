import { Job, JobSource, SearchFilters } from './types'

export class RemotiveAdapter implements JobSource {
  name = 'remotive'
  supportsDirectApply = false

  async search(query: string, filters: SearchFilters): Promise<Job[]> {
    try {
      const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=40`
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'GetYourJob-SaaS'
        }
      })

      if (!response.ok) {
        console.error(`Remotive API responded with status: ${response.status}`)
        return []
      }

      const data = await response.json()
      if (!data.jobs || !Array.isArray(data.jobs)) {
        return []
      }

      return data.jobs.map((job: any) => {
        // Parse salary string e.g. "$80k - $100k" or "80000 - 100000"
        let salaryMin: number | null = null
        let salaryMax: number | null = null
        let salaryDisclosed = false

        if (job.salary) {
          const cleaned = job.salary.toLowerCase().replace(/,/g, '')
          // Match numbers with optional 'k'
          const matches = cleaned.match(/(\d+)\s*k?/g)
          if (matches && matches.length > 0) {
            salaryDisclosed = true
            const parseVal = (str: string) => {
              const num = parseInt(str)
              return str.includes('k') ? num * 1000 : num
            }
            salaryMin = parseVal(matches[0])
            if (matches.length > 1) {
              salaryMax = parseVal(matches[1])
            }
          }
        }

        // Guess job type
        let jobType: Job['job_type'] = 'full_time'
        if (job.job_type) {
          const typeStr = job.job_type.toLowerCase()
          if (typeStr.includes('contract') || typeStr.includes('freelance')) jobType = 'contract'
          else if (typeStr.includes('intern')) jobType = 'internship'
          else if (typeStr.includes('part')) jobType = 'part_time'
        }

        // Clean description HTML tags
        const cleanDescription = job.description
          ? job.description.replace(/<\/?[^>]+(>|$)/g, "").trim()
          : ""

        // Extract experience years if present in text
        let expMin: number | null = null
        let expMax: number | null = null
        if (cleanDescription) {
          const expMatch = cleanDescription.match(/(\d+)\+?\s*(?:-\s*(\d+))?\s*years?\s*(?:of)?\s*experience/i)
          if (expMatch) {
            expMin = parseInt(expMatch[1])
            if (expMatch[2]) {
              expMax = parseInt(expMatch[2])
            }
          }
        }

        return {
          source: 'remotive',
          source_job_id: String(job.id),
          title: job.title,
          company: job.company_name,
          location: job.candidate_required_location || 'Remote',
          remote_type: 'remote', // Remotive is remote-only
          salary_min: salaryMin,
          salary_max: salaryMax,
          salary_disclosed: salaryDisclosed,
          experience_min_years: expMin,
          experience_max_years: expMax,
          job_type: jobType,
          posted_date: job.publication_date ? job.publication_date.split('T')[0] : null,
          apply_url: job.url,
          description_text: cleanDescription,
          is_active: true
        }
      })

    } catch (error) {
      console.error('RemotiveAdapter search error:', error)
      return []
    }
  }
}
