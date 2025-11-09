import type { NextApiRequest, NextApiResponse } from 'next'
import { openai, OPENAI_MODEL } from '../../../lib/openai'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  const { answers = {}, questions = [] } = req.body || {}

  try {
    let score = 0
    let feedback = ''
    let path: 'Science' | 'Art' = 'Science'

    // Use OpenAI chat completions API
    const prompt = `Score these answers (0-100) and pick a path Science or Art. Questions: ${JSON.stringify(questions)}. Answers: ${JSON.stringify(answers)}. Provide brief feedback.`
    
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [{ role: 'user', content: prompt }]
    })
    
    const text = completion.choices[0]?.message?.content || ''
    const m = text.match(/(\d{1,3})/)
    score = m ? Math.min(100, parseInt(m[1], 10)) : 70
    path = text.toLowerCase().includes('art') ? 'Art' : 'Science'
    feedback = text

    return res.json({ score, path, feedback })
  } catch (e: any) {
    console.error('Evaluate exam error:', e)
    // Fallback if OpenAI fails
    const qCount = questions.length || 4
    const answered = Object.values(answers).filter(a=> (a||'').trim().length >= 10).length
    const score = Math.round((answered / qCount) * 100)
    const path = score >= 50 ? 'Science' : 'Art'
    const feedback = 'Nice attempt! Strengthen your subject fundamentals and practice more.'
    
    return res.json({ score, path, feedback })
  }
}

