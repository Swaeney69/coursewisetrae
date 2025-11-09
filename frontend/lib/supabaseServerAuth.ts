import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string

export type AuthResult = {
  supabase: ReturnType<typeof createClient>
  userId: string
}

export function getBearerToken(req: any): string | null {
  const auth = req.headers?.authorization || ''
  const match = auth.match(/^Bearer\s+(.+)$/i)
  return match ? match[1] : null
}

export async function requireAuth(req: any): Promise<AuthResult> {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase env vars missing')
  }
  const token = getBearerToken(req)
  if (!token) {
    throw new Error('Missing Authorization bearer token')
  }
  const supabase = createClient(supabaseUrl, supabaseAnonKey)
  const { data: userData, error } = await supabase.auth.getUser(token)
  if (error || !userData?.user) {
    throw new Error('Invalid or expired token')
  }
  // Attach token so subsequent DB operations run under user JWT with RLS
  const authenticatedClient = createClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    }
  )
  
  return {
    supabase: authenticatedClient,
    userId: userData.user.id
  }
  // @ts-ignore
  await supabase.auth.setAuth(token)
  return { supabase, userId: userData.user.id }
}

