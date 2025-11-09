import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'

// Upsert a structured interview profile for a user
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  const { userId, profile } = req.body || {}
  if (!userId || !profile) return res.status(400).send('Missing userId or profile')

  try {
    if (!supabase) return res.status(500).send('Supabase not configured')

    const { error } = await supabase
      .from('ai_profiles')
      .upsert({ user_id: userId, profile, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })

    if (error) return res.status(400).send(error.message)
    return res.json({ ok: true })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Upsert profile error')
  }
}
