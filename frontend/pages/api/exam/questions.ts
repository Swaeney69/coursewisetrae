import type { NextApiRequest, NextApiResponse } from 'next'
import { generateQuestionSet, deriveProfileFromText, generatePersonalizedQuestionSet, InterviewProfile, OptionTag } from '../../../lib/exam'
import { supabase } from '../../../lib/supabaseServer'
import { openai, OPENAI_MODEL } from '../../../lib/openai'

function topicToTag(topic: string): OptionTag {
  const t = (topic || '').toLowerCase()
  if (t.includes('math') || t.includes('science') || t.includes('computer')) return 'STEM'
  if (t.includes('history') || t.includes('english') || t.includes('language')) return 'Arts'
  if (t.includes('geography')) return 'General'
  return 'General'
}

async function tryGenerateQuestionsAI(profile: InterviewProfile | null, feedbackText: string | null) {
  if (!openai) return null
  const profileText = profile ? JSON.stringify(profile) : ''
  const guidance = `Generate 50 modern high-school objective questions personalized to this student profile.
Profile: ${profileText}
Interview notes: ${feedbackText || ''}
Return ONLY JSON array with 50 items, each item strictly with keys:
{
  "text": string,
  "options": string[4],
  "correctIndex": 0|1|2|3,
  "explanation": string,
  "topic": string,
  "difficulty": "easy"|"medium"|"hard"
}
Avoid vague or trivial questions. Ensure correctness is unambiguous.
`
  try {
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [
        { role: 'system', content: 'You generate rigorous, age-appropriate objective exam questions.' },
        { role: 'user', content: guidance },
      ],
      temperature: 0.3,
    })
    const raw = completion.choices[0]?.message?.content || ''
    const start = raw.indexOf('[')
    const end = raw.lastIndexOf(']')
    if (start === -1 || end === -1) return null
    const jsonText = raw.slice(start, end + 1)
    const parsed = JSON.parse(jsonText)
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    const safe = parsed.slice(0, 50).map((q: any, i: number) => {
      const topic = String(q.topic || 'General')
      const tag = topicToTag(topic)
      const opts: string[] = Array.isArray(q.options) ? q.options.slice(0,4) : []
      const correctIndex = typeof q.correctIndex === 'number' && q.correctIndex >=0 && q.correctIndex < opts.length ? q.correctIndex : 0
      return {
        id: `ai${i + 1}`,
        text: String(q.text || 'Question'),
        options: opts.length === 4 ? opts : ['A','B','C','D'],
        correctIndex,
        explanation: String(q.explanation || 'Answer rationale.'),
        topic,
        difficulty: (q.difficulty === 'easy' || q.difficulty === 'medium' || q.difficulty === 'hard') ? q.difficulty : 'medium',
        optionTags: [tag, tag, tag, tag] as OptionTag[],
      }
    })
    return safe
  } catch (e) {
    console.warn('AI question generation failed:', (e as any)?.message || e)
    return null
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed')
  try {
    const userId = (req.query.userId as string) || ''
    const difficultyParam = (req.query.difficulty as string) || ''
    const difficultyBias = (['easy','medium','hard','balanced'] as const).includes(difficultyParam as any)
      ? (difficultyParam as any)
      : 'balanced'
    let questions
    if (userId && supabase) {
      let feedbackText: string | null = null
      // Prefer structured profile if available
      const { data: prof } = await supabase
        .from('ai_profiles')
        .select('profile')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (prof?.profile) {
        const profile = prof.profile as InterviewProfile
        // Try AI-generated personalized set first
        questions = await tryGenerateQuestionsAI(profile, null)
        if (!questions) {
          questions = generatePersonalizedQuestionSet(profile)
        }
      } else {
        // Fallback to AI feedback text parsing
        const { data } = await supabase
          .from('ai_feedback')
          .select('feedback')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (data?.feedback) {
          feedbackText = data.feedback || ''
          const profile = deriveProfileFromText(feedbackText)
          questions = await tryGenerateQuestionsAI(profile, feedbackText)
          if (!questions) {
            questions = generatePersonalizedQuestionSet(profile)
          }
        }
      }
    }
    if (!questions) {
      questions = generateQuestionSet({ difficultyBias })
    }
    return res.json({ questions })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Failed to generate questions')
  }
}
