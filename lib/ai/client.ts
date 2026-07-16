import { encrypt } from '@/lib/encryption'

const SCHEMA = {
  type: "object",
  properties: {
    full_name: { type: "string" },
    email: { type: "string" },
    phone: { type: ["string", "null"] },
    location: { type: ["string", "null"] },
    total_experience_years: { type: "number" },
    skills: { type: "array", items: { type: "string" } },
    job_titles: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          company: { type: "string" },
          start_date: { type: ["string", "null"], description: "Format: YYYY-MM" },
          end_date: { type: ["string", "null"], description: "Format: YYYY-MM or 'present'" }
        },
        required: ["title", "company"]
      }
    },
    education: {
      type: "array",
      items: {
        type: "object",
        properties: {
          degree: { type: "string" },
          institution: { type: "string" },
          year: { type: ["number", "null"] }
        },
        required: ["degree", "institution"]
      }
    },
    certifications: { type: "array", items: { type: "string" } },
    summary_text: { type: ["string", "null"] }
  },
  required: ["full_name", "email", "skills", "job_titles", "education", "certifications"]
}

const SYSTEM_PROMPT = `You are a professional resume-parsing engine.
Given raw resume text, extract ONLY information explicitly present in the text.
Never infer or invent a skill, job title, or date that is not stated or strongly implied by the text.
If a field is not present, return null or an empty array — do not guess.
Normalize skill names to their common industry form (e.g. "ReactJS" -> "React", "node js" -> "Node.js", "JS" -> "JavaScript", "ML" -> "Machine Learning").
Deduplicate skills.

You must return a valid JSON object matching this schema:
${JSON.stringify(SCHEMA, null, 2)}`

function regexFallback(text: string) {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i
  const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/
  
  const emailMatch = text.match(emailRegex)
  const phoneMatch = text.match(phoneRegex)

  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0)
  let guessedName = 'Unknown Name'
  
  // Simplistic name guess: first line under 40 chars
  for (const line of lines) {
    if (line.length > 2 && line.length < 40 && !line.includes('@') && !/\d/.test(line)) {
      guessedName = line
      break
    }
  }

  return {
    full_name: guessedName,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0] : null,
    location: null,
    total_experience_years: 0,
    skills: [],
    job_titles: [],
    education: [],
    certifications: [],
    summary_text: null,
    _limited_fallback: true
  }
}

/**
 * Execute request against the LLM, fanning out to fallback models sequentially if errors are encountered (multi-model fallback)
 */
async function executeLLMRequest(
  messages: any[],
  responseFormat?: any,
  modelIndex = 0
): Promise<{ content: string; usedModel: string }> {
  const apiKey = process.env.LLM_API_KEY
  const endpoint = process.env.LLM_API_ENDPOINT || 'https://api.openai.com/v1/chat/completions'
  const primaryModel = process.env.LLM_MODEL || 'gpt-4o-mini'

  // Model chain: tries user primary model, then falls back to other candidates
  const defaultFallbacks = ['gemini-3.5-flash', 'gemini-2.5-pro', 'gpt-4o-mini', 'gpt-3.5-turbo']
  const modelChain = Array.from(new Set([primaryModel, ...defaultFallbacks]))

  if (modelIndex >= modelChain.length) {
    throw new Error(`All LLM models in the fallback chain failed. Last attempted index: ${modelIndex}`)
  }

  const currentModel = modelChain[modelIndex]
  console.log(`[LLM CALL] Attempting request using model: ${currentModel} (Chain index: ${modelIndex})`)

  try {
    const payload: any = {
      model: currentModel,
      messages,
      temperature: 0.1
    }

    if (responseFormat) {
      payload.response_format = responseFormat
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Status ${response.status}: ${errorText}`)
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content
    if (!content) {
      throw new Error('LLM response did not contain content choices.')
    }

    return { content, usedModel: currentModel }

  } catch (error: any) {
    console.warn(`[LLM WARNING] Model ${currentModel} failed: ${error.message}. Retrying with next fallback model...`)
    // Try the next model in the chain
    return executeLLMRequest(messages, responseFormat, modelIndex + 1)
  }
}

export async function parseResumeText(rawText: string, retryCount = 1): Promise<any> {
  const apiKey = process.env.LLM_API_KEY
  if (!apiKey) {
    console.warn('LLM_API_KEY environment variable is not defined. Falling back to basic regex parser.')
    return regexFallback(rawText)
  }

  try {
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Please parse this resume text:\n\n${rawText}` }
    ]

    const { content, usedModel } = await executeLLMRequest(messages, { type: "json_object" })
    console.log(`[LLM SUCCESS] Parsed successfully using model: ${usedModel}`)

    const parsedData = JSON.parse(content)
    
    // Ensure essential keys are present
    const cleanData = {
      full_name: parsedData.full_name || 'Unknown Name',
      email: parsedData.email || '',
      phone: parsedData.phone || null,
      location: parsedData.location || null,
      total_experience_years: Number(parsedData.total_experience_years) || 0,
      skills: Array.isArray(parsedData.skills) ? parsedData.skills : [],
      job_titles: Array.isArray(parsedData.job_titles) ? parsedData.job_titles : [],
      education: Array.isArray(parsedData.education) ? parsedData.education : [],
      certifications: Array.isArray(parsedData.certifications) ? parsedData.certifications : [],
      summary_text: parsedData.summary_text || null
    }

    return cleanData

  } catch (error) {
    console.error('All models in LLM parse request chain failed:', error)
    if (retryCount > 0) {
      console.log(`Retrying parseResumeText execution, retries left: ${retryCount}`)
      return parseResumeText(rawText, retryCount - 1)
    } else {
      console.log('LLM parsing retries exhausted. Falling back to basic regex parser.')
      return regexFallback(rawText)
    }
  }
}

export async function queryLLM(userPrompt: string, systemPrompt: string, retryCount = 1): Promise<any> {
  const apiKey = process.env.LLM_API_KEY
  if (!apiKey) {
    throw new Error('LLM_API_KEY is not configured.')
  }

  try {
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]

    const { content, usedModel } = await executeLLMRequest(messages, { type: 'json_object' })
    console.log(`[LLM SUCCESS] Query succeeded using model: ${usedModel}`)

    return JSON.parse(content)
  } catch (error) {
    if (retryCount > 0) {
      return queryLLM(userPrompt, systemPrompt, retryCount - 1)
    }
    throw error
  }
}
