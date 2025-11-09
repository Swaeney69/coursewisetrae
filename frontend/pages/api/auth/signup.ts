import type { NextApiRequest, NextApiResponse } from 'next'
import { getSupabaseServer } from '../../../lib/supabaseServer'
import { randomUUID } from 'crypto'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  
  // For demo purposes with placeholder credentials, return mock data
  const { name, email, password } = req.body || {}
  if (!name || !email || !password) return res.status(400).send('Missing name, email, or password')

  try {
    // With real Supabase credentials, this would create a user and insert into users table
    // For now, we'll simulate a successful response
    
    // Generate a mock user ID as a valid UUID to match DB schema
    const mockUserId = randomUUID()
    
    // Return a successful response with mock data
    return res.status(200).json({
      token: 'mock_token_for_demo',
      user: { 
        id: mockUserId, 
        name, 
        email, 
        role: 'student' 
      }
    })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Unexpected error')
  }
}
