import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../lib/supabaseServer'
import { randomUUID } from 'crypto'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')

  const { email, password } = req.body || {}
  if (!email || !password) return res.status(400).send('Missing email or password')

  try {
    // For demo purposes, check if email contains 'admin' to simulate admin access
    if (!email.includes('admin')) {
      return res.status(403).send('Not authorized as admin')
    }
    
    // Return a successful response with mock admin data
    return res.status(200).json({
      token: 'mock_admin_token_for_demo',
      user: {
        id: randomUUID(),
        name: email.split('@')[0],
        email,
        role: 'admin'
      }
    })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Unexpected error')
  }
}
