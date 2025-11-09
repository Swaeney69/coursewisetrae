import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { userId } = req.query
  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed')
  
  try {
    if (supabase) {
      // Check if user has an AI profile in the database
      const { data, error } = await supabase
        .from('ai_profiles')
        .select('id, created_at')
        .eq('user_id', userId as string)
        .single()

      if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
        return res.status(400).send(error.message)
      }

      return res.json({ 
        profile: data || null,
        hasProfile: !!data 
      })
    }
    return res.json({ profile: null, hasProfile: false })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Get AI profile error')
  }
}