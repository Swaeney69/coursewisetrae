import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { id, email, firstName, lastName, avatarUrl, bio } = req.body

  if (!id) return res.status(400).json({ error: 'Missing id' })

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY! // must be set in deployment secrets
  )

  const { data, error } = await supabaseAdmin
    .from('user_profiles')
    .upsert(
      {
        id,
        email,
        first_name: firstName ?? null,
        last_name: lastName ?? null,
        avatar_url: avatarUrl ?? null,
        bio: bio ?? null,
        updated_at: new Date().toISOString()
      },
      { returning: 'representation' }
    )

  if (error) {
    return res.status(500).json({ error: error.message })
  }

  return res.status(200).json({ data })
}
