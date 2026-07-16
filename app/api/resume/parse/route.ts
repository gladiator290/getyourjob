import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

if (typeof global.DOMMatrix === 'undefined') {
  (global as any).DOMMatrix = class DOMMatrix {}
}
if (typeof global.ImageData === 'undefined') {
  (global as any).ImageData = class ImageData {}
}
if (typeof global.Path2D === 'undefined') {
  (global as any).Path2D = class Path2D {}
}

const { PDFParse } = require('pdf-parse')
import mammoth from 'mammoth'
import { parseResumeText } from '@/lib/ai/client'

// Next.js App Router route configuration
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    // 3. Validate size (<5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ 
        error: `File is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please upload a file under 5MB.` 
      }, { status: 400 })
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer())
    let extractedText = ''
    const fileType = file.name.split('.').pop()?.toLowerCase()

    // 4. Extract text based on file type
    if (fileType === 'pdf') {
      try {
        const parser = new PDFParse({ data: fileBuffer })
        const pdfData = await parser.getText()
        await parser.destroy()
        extractedText = pdfData.text || ''
      } catch (err: any) {
        console.error('PDF parsing error:', err)
        return NextResponse.json({ error: 'Failed to extract text from PDF file.' }, { status: 500 })
      }
    } else if (fileType === 'docx') {
      try {
        const docxData = await mammoth.extractRawText({ buffer: fileBuffer })
        extractedText = docxData.value || ''
      } catch (err: any) {
        console.error('DOCX parsing error:', err)
        return NextResponse.json({ error: 'Failed to extract text from DOCX file.' }, { status: 500 })
      }
    } else {
      return NextResponse.json({ error: 'Unsupported file type. Please upload a PDF or DOCX file.' }, { status: 400 })
    }

    const cleanedText = extractedText.trim()

    // 5. Check if document is scanned (scanned/image check)
    if (cleanedText.length < 150) {
      // Return warning and allow manual entry
      return NextResponse.json({
        warning: 'Scanned/image document detected. Text extraction was limited. Please enter details manually or re-upload a clear text PDF.',
        raw_text: '',
        full_name: '',
        email: '',
        phone: null,
        location: null,
        total_experience_years: 0,
        skills: [],
        job_titles: [],
        education: [],
        certifications: [],
        summary_text: null
      })
    }

    // 6. Perform LLM Structured Extraction
    const parsedResume = await parseResumeText(cleanedText)

    // Track usage counter
    const { trackUsage } = require('@/lib/supabase/usage')
    await trackUsage(supabase, user.id, 'resumes_parsed')

    return NextResponse.json({
      ...parsedResume,
      raw_text: cleanedText
    })

  } catch (error: any) {
    console.error('Resume parse error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
