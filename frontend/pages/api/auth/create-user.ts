import { NextApiRequest, NextApiResponse } from 'next'
import { createServerSupabaseClient } from '../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const supabase = createServerSupabaseClient({ req, res })
    
    // Get user data from request body
    const { id, email, name, role } = req.body
    
    if (!id || !email || !role) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Insert or update user in the database
    const { data, error } = await supabase
      .from('users')
      .upsert({
        id,
        email,
        name: name || email.split('@')[0],
        role,
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating user:', error)
      return res.status(500).json({ error: 'Failed to create user profile' })
    }

    return res.status(200).json({ user: data })
  } catch (error) {
    console.error('Server error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}