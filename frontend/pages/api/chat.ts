import type { NextApiRequest, NextApiResponse } from 'next'
import { openai, OPENAI_MODEL } from '../../lib/openai'
import { supabase } from '../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  const { userId, hobbies = '', skills = '', aspirations = '', goals = '' } = req.body || {}

  try {
    let recommendations: string[] = []
    let feedback = ''

    // Use OpenAI chat completions API
    const prompt = `Given this student profile:\nHobbies: ${hobbies}\nSkills: ${skills}\nAspirations: ${aspirations}\nGoals: ${goals}\nRecommend 4 course areas and a short motivational feedback.`
    
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [{ role: 'user', content: prompt }]
    })
    
    const text = completion.choices[0]?.message?.content || ''
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
    recommendations = lines.filter(l => l.toLowerCase().includes('course') || l.includes('-')).slice(0,4)
    
    if (recommendations.length === 0) {
      recommendations = lines.slice(0,4)
    }
    
    feedback = lines.slice(4).join(' ')

    if (supabase && userId) {
      for (const course of recommendations) {
        await supabase.from('recommendations').insert({ user_id: userId, course })
      }
      await supabase.from('ai_feedback').insert({ user_id: userId, feedback })
    }

    return res.json({ recommendations, feedback })
  } catch (e: any) {
    console.error('Chat API error:', e)
    // Fallback if OpenAI fails
    const interests = `${hobbies} ${skills} ${aspirations} ${goals}`.toLowerCase()
    const recs = [] as string[]
    if (interests.includes('math') || interests.includes('science')) recs.push('STEM Fundamentals')
    if (interests.includes('art') || interests.includes('design')) recs.push('Creative Arts Basics')
    if (interests.includes('code') || interests.includes('program')) recs.push('Intro to Programming')
    if (interests.includes('business') || interests.includes('marketing')) recs.push('Business & Marketing 101')
    const recommendations = recs.length ? recs : ['General Studies', 'Soft Skills', 'Digital Literacy', 'Career Exploration']
    const feedback = 'Thanks for sharing! Based on your profile, here are tailored courses and suggestions.'
    
    if (supabase && userId) {
      for (const course of recommendations) {
        await supabase.from('recommendations').insert({ user_id: userId, course })
      }
      await supabase.from('ai_feedback').insert({ user_id: userId, feedback })
    }
    
    return res.json({ recommendations, feedback })
  }
}

