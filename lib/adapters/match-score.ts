import { Job } from './types'

/**
 * Normalizes a string by converting it to lowercase, removing non-alphanumeric characters, and collapsing whitespace.
 */
function normalizeString(str: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Computes character bigrams for Jaccard similarity.
 */
function getBigrams(str: string): Set<string> {
  const normalized = normalizeString(str)
  const bigrams = new Set<string>()
  for (let i = 0; i < normalized.length - 1; i++) {
    bigrams.add(normalized.substring(i, i + 2))
  }
  return bigrams
}

/**
 * Calculates Jaccard similarity coefficient between two strings based on bigrams.
 * Returns a value between 0 and 1.
 */
export function jaccardSimilarity(str1: string, str2: string): number {
  const setA = getBigrams(str1)
  const setB = getBigrams(str2)
  
  if (setA.size === 0 && setB.size === 0) return 1
  if (setA.size === 0 || setB.size === 0) return 0

  let intersectionSize = 0
  setA.forEach(val => {
    if (setB.has(val)) intersectionSize++
  })

  return intersectionSize / (setA.size + setB.size - intersectionSize)
}

/**
 * Tokenizes a string into a frequency map of alphanumeric words.
 */
function wordFreqMap(str: string): Map<string, number> {
  const words = normalizeString(str).split(' ').filter(w => w.length > 0)
  const map = new Map<string, number>()
  words.forEach(word => {
    map.set(word, (map.get(word) || 0) + 1)
  })
  return map
}

/**
 * Calculates cosine similarity between two strings based on word frequencies.
 * Returns a value between 0 and 1.
 */
export function cosineSimilarity(str1: string, str2: string): number {
  const mapA = wordFreqMap(str1)
  const mapB = wordFreqMap(str2)

  if (mapA.size === 0 && mapB.size === 0) return 1
  if (mapA.size === 0 || mapB.size === 0) return 0

  let dotProduct = 0
  mapA.forEach((freq, word) => {
    if (mapB.has(word)) {
      dotProduct += freq * mapB.get(word)!
    }
  })

  let normA = 0
  mapA.forEach(freq => normA += freq * freq)
  normA = Math.sqrt(normA)

  let normB = 0
  mapB.forEach(freq => normB += freq * freq)
  normB = Math.sqrt(normB)

  return dotProduct / (normA * normB)
}

/**
 * Fuzzy matches two jobs to check if they are duplicates.
 * Based on title + company + location similarity.
 */
export function areJobsDuplicate(jobA: Job, jobB: Job): boolean {
  const stringA = `${jobA.company} | ${jobA.title} | ${jobA.location || ''}`
  const stringB = `${jobB.company} | ${jobB.title} | ${jobB.location || ''}`
  
  // If Jaccard bigram similarity is higher than 85%, mark as duplicate
  const similarity = jaccardSimilarity(stringA, stringB)
  return similarity >= 0.85
}

/**
 * Computes the relevance match score between a Job and a User's parsed Resume Profile.
 * Formula (BRD Ch 4.4):
 * match_score = (0.5 * skill_overlap_ratio)
 *             + (0.25 * title_similarity_score)
 *             + (0.15 * experience_fit_score)
 *             + (0.10 * location_fit_score)
 */
export function calculateMatchScore(job: Job, resumeProfile: {
  skills: string[]
  job_titles: any[]
  total_experience_years: number
  location: string | null
}): number {
  if (!resumeProfile) return 0

  // 1. Skill Overlap Ratio (0.5 weight)
  // Check how many of the user's skills appear in the job's title or description text
  let skillOverlapRatio = 0
  const userSkills = resumeProfile.skills || []
  if (userSkills.length > 0) {
    const jobText = `${job.title} ${job.description_text || ''}`.toLowerCase()
    let matchedSkills = 0
    
    userSkills.forEach(skill => {
      const normalizedSkill = skill.toLowerCase()
      // Use boundary checks to prevent matching substrings (e.g. 'c' inside 'cloud')
      // If skill contains special characters, use dynamic substring matching
      const hasSpecialChar = /[^a-zA-Z0-9\s]/.test(normalizedSkill)
      if (hasSpecialChar) {
        if (jobText.includes(normalizedSkill)) {
          matchedSkills++
        }
      } else {
        const regex = new RegExp(`\\b${normalizedSkill}\\b`, 'i')
        if (regex.test(jobText)) {
          matchedSkills++
        }
      }
    })
    
    skillOverlapRatio = matchedSkills / userSkills.length
  }

  // 2. Title Similarity Score (0.25 weight)
  // Compare the job's title against the user's latest/most recent job title
  let titleSimilarityScore = 0
  const userTitles = resumeProfile.job_titles || []
  let userMostRecentTitle = ''
  if (userTitles.length > 0) {
    // Rely on array order (assuming index 0 or order parsed is chronological, or check dates)
    userMostRecentTitle = userTitles[0]?.title || ''
  }
  
  if (userMostRecentTitle && job.title) {
    titleSimilarityScore = cosineSimilarity(userMostRecentTitle, job.title)
  }

  // 3. Experience Fit Score (0.15 weight)
  // Formula: 1 - min(1, |user_years - jd_required_years| / 5)
  let experienceFitScore = 1.0
  const userYears = resumeProfile.total_experience_years || 0
  const jdRequiredYears = job.experience_min_years !== null ? job.experience_min_years : null

  if (jdRequiredYears !== null) {
    const diff = Math.abs(userYears - jdRequiredYears)
    experienceFitScore = 1 - Math.min(1, diff / 5)
  }

  // 4. Location Fit Score (0.10 weight)
  // 1 if exact/remote match, 0.5 if same state/region, 0 otherwise
  let locationFitScore = 0
  if (job.remote_type === 'remote') {
    locationFitScore = 1.0
  } else if (resumeProfile.location && job.location) {
    const userLoc = normalizeString(resumeProfile.location)
    const jobLoc = normalizeString(job.location)

    if (userLoc === jobLoc || jobLoc.includes(userLoc) || userLoc.includes(jobLoc)) {
      locationFitScore = 1.0
    } else {
      // Check state/country overlap (splitting by comma)
      const userLocParts = userLoc.split(' ')
      const matchesPart = userLocParts.some(part => part.length > 3 && jobLoc.includes(part))
      if (matchesPart) {
        locationFitScore = 0.5
      }
    }
  } else {
    // Fallback if location not specified
    locationFitScore = 0.5
  }

  // Compute final weighted score (out of 100)
  const finalScore = (0.5 * skillOverlapRatio) +
                     (0.25 * titleSimilarityScore) +
                     (0.15 * experienceFitScore) +
                     (0.10 * locationFitScore)

  return Math.round(finalScore * 100)
}
