import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query
  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed')
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('exams')
        .select('score,path,created_at')
        .eq('user_id', id as string)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()
      if (error) return res.status(400).send(error.message)
      return res.json({ score: data?.score || 0, path: data?.path || null, takenAt: data?.created_at || null })
    }
    return res.json({ score: 0, path: null, takenAt: null })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Get latest exam error')
  }
}

