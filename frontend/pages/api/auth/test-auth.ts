import { NextApiRequest, NextApiResponse } from 'next'
import { createServerSupabaseClient } from '../../../lib/supabaseServer'

/**
 * This endpoint tests the authentication system by:
 * 1. Verifying the user's session
 * 2. Returning user data if authenticated
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Initialize Supabase server client with the request context
    const supabase = createServerSupabaseClient({ req, res })
    
    // Get user session
    const { data: { session } } = await supabase.auth.getSession()
    
    if (!session) {
      return res.status(401).json({
        authenticated: false,
        message: 'Not authenticated'
      })
    }
    
    // Get user data from database
    const { data: userData, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', session.user.id)
      .single()
      
    if (error) {
      console.error('Error fetching user data:', error)
      return res.status(500).json({ error: 'Failed to fetch user data' })
    }
    
    // Return authentication status and user data
    return res.status(200).json({
      authenticated: true,
      user: session.user,
      profile: userData
    })
  } catch (error) {
    console.error('Auth test error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}