import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  try {
    if (supabase) {
      await supabase.from('exams').delete().eq('user_id', id as string)
      await supabase.from('saved_courses').delete().eq('user_id', id as string)
      await supabase.from('recommendations').delete().eq('user_id', id as string)
      await supabase.from('ai_feedback').delete().eq('user_id', id as string)
      await supabase.from('users').delete().eq('id', id as string)
    }
    return res.json({ ok: true })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Delete student error')
  }
}

