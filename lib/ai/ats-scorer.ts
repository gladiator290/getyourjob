/**
 * Evaluates a resume profile against a target Job Description using the Chapter 7.2 weighted rubric.
 * Returns a detailed breakdown of the 5 factors and a final weighted overall score.
 */

export interface ATSScoreBreakdown {
  keywordMatch: number       // Weight: 35%
  formatting: number         // Weight: 25%
  completeness: number       // Weight: 15%
  quantifiedImpact: number   // Weight: 15%
  lengthFit: number          // Weight: 10%
  overall: number            // Weighted sum
}

export function evaluateATSScore(
  resumeProfile: {
    skills: string[]
    job_titles: any[]
    total_experience_years: number
    summary_text?: string
    experience_items?: any[]
    education_items?: any[]
    email?: string
    phone?: string
  },
  targetJD: string
): ATSScoreBreakdown {
  const jdText = (targetJD || '').toLowerCase()

  // 1. Keyword Match (35%)
  // Measures overlap between resume skills/keywords and target JD requirements
  let keywordMatch = 0
  const userSkills = resumeProfile.skills || []
  if (userSkills.length > 0) {
    let matchedCount = 0
    userSkills.forEach(skill => {
      const normalizedSkill = skill.toLowerCase()
      // Boundary check to prevent substring matching
      const hasSpecial = /[^a-zA-Z0-9\s]/.test(normalizedSkill)
      if (hasSpecial) {
        if (jdText.includes(normalizedSkill)) matchedCount++
      } else {
        const regex = new RegExp(`\\b${normalizedSkill}\\b`, 'i')
        if (regex.test(jdText)) matchedCount++
      }
    })
    
    // Calculate overlap ratio (if JD is short, adjust base, default to user skills count)
    const baseCount = Math.max(5, Math.min(userSkills.length, 15))
    keywordMatch = Math.round(Math.min(100, (matchedCount / baseCount) * 100))
  } else {
    keywordMatch = 0
  }

  // 2. Formatting Compatibility (25%)
  // Simple programmatic check: standard structured JSON resume format receives a base 100/100, 
  // but penalizes if summary is overly long or section headers are missing.
  let formatting = 100
  if (!resumeProfile.summary_text) formatting -= 10
  if (!resumeProfile.skills || resumeProfile.skills.length === 0) formatting -= 10
  if (!resumeProfile.experience_items || resumeProfile.experience_items.length === 0) formatting -= 20
  if (!resumeProfile.education_items || resumeProfile.education_items.length === 0) formatting -= 20
  formatting = Math.max(0, formatting)

  // 3. Section Completeness (15%)
  // Contact info, Skills, Experience, Education all present
  let completeness = 0
  if (resumeProfile.email || resumeProfile.phone) completeness += 25
  if (resumeProfile.skills && resumeProfile.skills.length > 0) completeness += 25
  if (resumeProfile.experience_items && resumeProfile.experience_items.length > 0) completeness += 25
  if (resumeProfile.education_items && resumeProfile.education_items.length > 0) completeness += 25

  // 4. Quantified Achievements (15%)
  // Presence of numbers/metrics (%, currency, time saved, digits) in experience bullet points
  let quantifiedImpact = 0
  const experienceItems = resumeProfile.experience_items || []
  let totalBullets = 0
  let quantifiedBullets = 0

  experienceItems.forEach((exp: any) => {
    // Process description text or bullets
    const bullets = exp.description ? exp.description.split('\n') : []
    bullets.forEach((bullet: string) => {
      const trimmed = bullet.trim()
      if (trimmed.length > 5) {
        totalBullets++
        // Check for numbers, percentage sign, or currencies
        const hasMetrics = /[\d]+%|[\d]+\s*(?:percent|hr|hrs|hours|days|months|years|users|transactions|customers|scale|revenue|INR|USD|₹|\$|€)/i.test(trimmed)
        if (hasMetrics) {
          quantifiedBullets++
        }
      }
    })
  })

  if (totalBullets > 0) {
    quantifiedImpact = Math.round(Math.min(100, (quantifiedBullets / totalBullets) * 100))
  } else {
    quantifiedImpact = 0
  }

  // 5. Length Appropriateness (10%)
  // 1 page for <5 years experience (approx. 800 - 2500 chars), up to 2 for 5+ years (approx. 1500 - 4500 chars)
  let lengthFit = 100
  const expYears = resumeProfile.total_experience_years || 0
  
  // Approximate total characters
  let charCount = 0
  charCount += (resumeProfile.summary_text || '').length
  userSkills.forEach(s => charCount += s.length)
  experienceItems.forEach((exp: any) => {
    charCount += (exp.title || '').length
    charCount += (exp.company || '').length
    charCount += (exp.description || '').length
  })
  const educationItems = resumeProfile.education_items || []
  educationItems.forEach((edu: any) => {
    charCount += (edu.degree || '').length
    charCount += (edu.school || '').length
  })

  if (expYears < 5) {
    // Target: 800 - 2500 characters
    if (charCount < 800) {
      const penalty = Math.round(((800 - charCount) / 800) * 40)
      lengthFit -= penalty
    } else if (charCount > 2500) {
      const penalty = Math.round(((charCount - 2500) / 2500) * 30)
      lengthFit -= penalty
    }
  } else {
    // Target: 1500 - 4500 characters
    if (charCount < 1500) {
      const penalty = Math.round(((1500 - charCount) / 1500) * 40)
      lengthFit -= penalty
    } else if (charCount > 4500) {
      const penalty = Math.round(((charCount - 4500) / 4500) * 30)
      lengthFit -= penalty
    }
  }
  lengthFit = Math.max(0, Math.min(100, lengthFit))

  // Weighted score calculation
  const overall = Math.round(
    (0.35 * keywordMatch) +
    (0.25 * formatting) +
    (0.15 * completeness) +
    (0.15 * quantifiedImpact) +
    (0.10 * lengthFit)
  )

  return {
    keywordMatch,
    formatting,
    completeness,
    quantifiedImpact,
    lengthFit,
    overall
  }
}
