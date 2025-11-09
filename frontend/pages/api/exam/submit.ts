import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'
import { deriveProfileFromText, InterviewProfile } from '../../../lib/exam'

type Question = {
  id: string
  correctIndex: number
  optionTags?: ('STEM'|'Arts'|'Mixed'|'General')[]
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  const { userId, answers = {}, questions = [] } = req.body || {}
  if (!userId || !Array.isArray(questions)) return res.status(400).send('Missing userId or invalid questions')

  try {
    const total = questions.length || 50
    let answered = 0
    let correctCount = 0
    let stem = 0, arts = 0
    let mixed = 0, general = 0
    for (const q of questions as Question[]) {
      const a = answers[q.id]
      if (typeof a === 'number') {
        answered += 1
        // Count correctness
        if (typeof q.correctIndex === 'number' && a === q.correctIndex) {
          correctCount += 1
        }
        const tag = q.optionTags && q.optionTags[a]
        if (tag === 'STEM') stem += 1
        else if (tag === 'Arts') arts += 1
        else if (tag === 'Mixed') mixed += 1
        else if (tag === 'General') general += 1
      }
    }
    // Score based on correctness; unanswered count as incorrect
    const score = Math.round((correctCount / total) * 100)

    // Derive profile from latest AI feedback for course recommendations
    let profileText = ''
    if (supabase) {
      const { data } = await supabase
        .from('ai_feedback')
        .select('feedback')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      profileText = data?.feedback || ''
    }
    const profile: InterviewProfile = deriveProfileFromText(profileText)

    // Weighted path inference (Science, Art, Design, Civic Tech, Media)
    const weights: Record<string, number> = {
      'Science': 0,
      'Art': 0,
      'Design': 0,
      'Civic Tech': 0,
      'Media': 0,
      'General': 0,
    }

    // Base signals from selected optionTags
    weights['Science'] += stem * 1.0
    weights['Art'] += arts * 1.0
    weights['General'] += general * 0.5
    weights['Civic Tech'] += mixed * 0.8
    weights['Design'] += arts * 0.5 // creative signals tilt toward Design

    // Profile-driven adjustments
    for (const i of profile.interests || []) {
      const ii = i.toLowerCase()
      if (ii.includes('math') || ii.includes('science') || ii.includes('computer')) weights['Science'] += 2
      if (ii.includes('design')) weights['Design'] += 2
      if (ii.includes('civic')) weights['Civic Tech'] += 2
      if (ii.includes('media') || ii.includes('english') || ii.includes('history')) weights['Media'] += 1.5
      if (ii.includes('english') || ii.includes('history')) weights['Art'] += 1
    }
    for (const g of profile.goals || []) {
      const gg = g.toLowerCase()
      if (gg.includes('creative') || gg.includes('portfolio')) weights['Design'] += 1.5
      if (gg.includes('community')) weights['Civic Tech'] += 1.5
      if (gg.includes('career')) weights['Media'] += 1
      if (gg.includes('college')) weights['Science'] += 1
    }
    for (const s of profile.styles || []) {
      const ss = s.toLowerCase()
      if (ss.includes('project')) weights['Civic Tech'] += 1
      if (ss.includes('visual')) weights['Design'] += 1
      if (ss.includes('collaborative')) weights['Media'] += 0.5
    }

    // Pick highest weight path (tie-breaker: Science > Design > Civic Tech > Media > Art > General)
    const order = ['Science','Design','Civic Tech','Media','Art','General']
    const path = order.sort((a,b)=> (weights[b] - weights[a]))[0] as 'Science'|'Art'|'Design'|'Civic Tech'|'Media'|'General'

    // Recommendation catalog per path
    const recommendCatalog: Record<typeof path, string[]> = {
      'Science': [
        'Intro to Python for Problem Solving',
        'Hands-on Physics: Everyday Mechanics',
        'Data Science Basics with Spreadsheets',
        'Biology Lab Skills at Home',
        'Algebra Bootcamp: Functions and Graphs',
      ],
      'Art': [
        'Creative Writing Workshop',
        'Digital Illustration Foundations',
        'Film and Storytelling Basics',
        'Music Production with Free Tools',
        'Design Thinking for School Projects',
      ],
      'Design': [
        'Human-Centered Design Basics',
        'Visual Storytelling & Layout',
        'Figma for Beginners',
        'Introduction to UX Research',
        'Portfolio Projects: From Idea to Prototype',
      ],
      'Civic Tech': [
        'Civic Problem-Solving with Data',
        'Community Mapping & GIS Basics',
        'Public Policy for Teens',
        'Hack for Good: Project Starter',
        'Digital Tools for Local Impact',
      ],
      'Media': [
        'Podcasting 101',
        'Video Editing for Beginners',
        'Journalism & Ethics Basics',
        'Social Media Content Strategy',
        'Storytelling Across Platforms',
      ],
      'General': [
        'Study Skills & Productivity',
        'Critical Thinking Workshop',
        'Digital Literacy Essentials',
        'Exploring Careers & Paths',
      ],
    }

    const preferred = recommendCatalog[path]
    const tailored = preferred.slice(0, 3)

    // Store recommendations
    if (supabase) {
      const rows = tailored.map((course) => ({ user_id: userId, course }))
      const { error } = await supabase.from('recommendations').insert(rows)
      if (error) {
        // Non-blocking: continue even if recommendation insert fails
        console.warn('Recommendation insert error:', error.message)
      }
    }

    if (supabase) {
      const { error } = await supabase.from('exams').insert({ user_id: userId, score, path })
      if (error) return res.status(400).send(error.message)
    }

    const signals = { STEM: stem, Arts: arts, Mixed: mixed, General: general, Weights: weights }
    return res.json({ score, path, recommendations: tailored, signals, profile })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Submit exam error')
  }
}
