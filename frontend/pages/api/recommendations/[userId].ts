import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { userId } = req.query
  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed')
  try {
    if (supabase) {
      const { data, error } = await supabase.from('recommendations').select('course').eq('user_id', userId as string)
      if (error) return res.status(400).send(error.message)
      return res.json({ recommendations: (data || []).map(r => r.course) })
    }
    return res.json({ recommendations: [] })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Get recommendations error')
  }
}

