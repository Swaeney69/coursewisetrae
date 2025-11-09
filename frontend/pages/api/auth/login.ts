import type { NextApiRequest, NextApiResponse } from 'next'
import { getSupabaseServer } from '../../../lib/supabaseServer'
import { randomUUID } from 'crypto'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')

  const { email, password } = req.body || {}
  if (!email || !password) return res.status(400).send('Missing email or password')

  try {
    // For demo purposes with placeholder credentials, return mock data
    // In a real app, this would verify credentials with Supabase
    
    // Return a successful response with mock data
    return res.status(200).json({
      token: 'mock_token_for_demo',
      user: {
        id: randomUUID(),
        name: email.split('@')[0], // Use part of email as mock name
        email,
        role: 'student'
      }
    })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Unexpected error')
  }
}
