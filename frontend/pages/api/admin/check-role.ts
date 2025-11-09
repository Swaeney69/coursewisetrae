import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_KEY

  console.log('Check-role environment check:')
  console.log('- NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing')
  console.log('- SUPABASE_SERVICE_KEY:', serviceKey ? 'Set' : 'Missing')

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: 'Supabase environment variables are missing' })
  }

  const supabase = createClient(supabaseUrl, serviceKey)

  try {
    const { userId } = req.body as { userId?: string }
    console.log('Checking role for userId:', userId)
    
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' })
    }

    const { data, error } = await supabase
      .from('users')
      .select('role, email')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Database error when checking role:', error)
      return res.status(400).json({ error: error.message })
    }

    if (!data) {
      console.error('User not found in database:', userId)
      return res.status(404).json({ error: 'User not found' })
    }

    console.log('Role check result:', data)
    return res.status(200).json({ role: data.role, email: data.email })
  } catch (err: any) {
    console.error('check-role error:', err)
    return res.status(500).json({ error: 'An unexpected error occurred', details: err.message })
  }
}
