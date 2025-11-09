import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  const { userId, attemptId, answers = {}, timeLeft = 0, flags = {}, currentIndex = 0 } = req.body || {}

  if (!userId || !attemptId) return res.status(400).send('Missing userId or attemptId')
  try {
    if (supabase) {
      const { error } = await supabase
        .from('exam_progress')
        .upsert({
          user_id: userId,
          attempt_id: attemptId,
          answers,
          time_left: timeLeft,
          flags,
          current_index: currentIndex,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'attempt_id' })
      if (error) return res.status(400).send(error.message)
    }
    return res.json({ ok: true })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Progress save error')
  }
}

