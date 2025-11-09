import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || '';

// This endpoint should only be used in development
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'This endpoint is not available in production' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Log environment variables (without revealing full keys)
  console.log('Environment check:');
  console.log('- NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing');
  console.log('- SUPABASE_SERVICE_KEY:', supabaseServiceKey ? 'Set' : 'Missing');

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(500).json({ 
      error: 'Missing required environment variables',
      details: {
        NEXT_PUBLIC_SUPABASE_URL: !supabaseUrl ? 'Missing' : 'Set',
        SUPABASE_SERVICE_KEY: !supabaseServiceKey ? 'Missing' : 'Set'
      }
    });
  }

  try {
    // Create a Supabase client with the service key for admin operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Test user credentials
    const email = 'admin@coursewise.com';
    const password = 'Admin123!';

    // First, try to delete the user if they exist (clean slate approach)
    try {
      // Find user by email
      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .single();

      if (userData?.id) {
        // Delete from auth if exists
        await supabase.auth.admin.deleteUser(userData.id);
        console.log('Deleted existing user:', userData.id);
      }
    } catch (deleteError) {
      console.log('No existing user to delete or error:', deleteError);
      // Continue with creation - don't return error
    }

    // Create new user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError) {
      console.error('Error creating user:', authError);
      return res.status(400).json({ 
        error: authError.message,
        details: authError
      });
    }

    const userId = authData?.user?.id;
    if (!userId) {
      return res.status(400).json({ error: 'Failed to create user - no user ID returned' });
    }

    console.log('Created user with ID:', userId);

    // Create profile in users table with admin role
    const { error: profileError } = await supabase
      .from('users')
      .upsert({
        id: userId,
        email,
        role: 'admin',
        name: 'Admin User',
      });

    if (profileError) {
      console.error('Error creating user profile:', profileError);
      return res.status(400).json({ 
        error: profileError.message,
        details: profileError
      });
    }

    // Verify the user was created correctly
    const { data: verifyData, error: verifyError } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (verifyError || !verifyData) {
      console.error('Error verifying user creation:', verifyError);
      return res.status(400).json({ 
        error: 'User created but verification failed',
        details: verifyError || 'No user found after creation'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Test admin user is ready. Use the credentials below to log in.',
      credentials: {
        email,
        password,
      },
      userId: userId,
      profile: verifyData
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return res.status(500).json({ 
      error: 'An unexpected error occurred',
      details: error
    });
  }
}
