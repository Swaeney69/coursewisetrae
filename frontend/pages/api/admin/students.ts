import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed')
  try {
    if (supabase) {
      const { data: users, error } = await supabase.from('users').select('id,name,email,role').eq('role', 'student')
      if (error) return res.status(400).send(error.message)
      const students = [] as any[]
      for (const u of users || []) {
        const { data: exam } = await supabase.from('exams').select('score,path').eq('user_id', u.id).order('created_at', { ascending: false }).limit(1).single()
        const { data: recs } = await supabase.from('recommendations').select('course').eq('user_id', u.id)
        const { data: fb } = await supabase.from('ai_feedback').select('feedback').eq('user_id', u.id).order('created_at', { ascending: false }).limit(1).single()
        students.push({
          id: u.id,
          name: u.name,
          email: u.email,
          examScore: exam?.score || 0,
          path: exam?.path || 'Science',
          recommendedCourses: (recs || []).map(r => r.course),
          aiFeedback: fb?.feedback || ''
        })
      }
      return res.json({ students })
    }
    return res.json({ students: [] })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Admin list error')
  }
}

