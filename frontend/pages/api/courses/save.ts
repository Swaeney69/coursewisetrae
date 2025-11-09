import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  const { userId, course } = req.body || {}
  try {
    if (supabase) {
      const { error } = await supabase.from('saved_courses').insert({ user_id: userId, course })
      if (error) return res.status(400).send(error.message)
    }
    return res.json({ ok: true })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Save course error')
  }
}

