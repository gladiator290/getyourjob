export interface Job {
  id?: string
  source: string
  source_job_id: string
  title: string
  company: string
  location: string | null
  remote_type: 'onsite' | 'remote' | 'hybrid' | null
  salary_min: number | null
  salary_max: number | null
  salary_disclosed: boolean
  experience_min_years: number | null
  experience_max_years: number | null
  job_type: 'full_time' | 'internship' | 'contract' | 'part_time' | null
  posted_date: string | null // Format: YYYY-MM-DD
  apply_url: string
  description_text: string | null
  is_active: boolean
  match_score?: number // Computed dynamically per-user query
}

export interface SearchFilters {
  location?: string
  job_type?: string
  remote_only?: boolean
  experience_years?: number
}

export interface JobSource {
  name: string
  supportsDirectApply: boolean
  search(query: string, filters: SearchFilters): Promise<Job[]>
}
