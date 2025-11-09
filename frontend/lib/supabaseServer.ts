import { createClient } from '@supabase/supabase-js'

export function getSupabaseServer(accessToken?: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
  const supabase = createClient(url, anon, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : {},
  })
  return supabase
}

export async function getUserFromBearer(req: { headers: Record<string, any> }) {
  const auth = req.headers['authorization'] || req.headers['Authorization']
  const token = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : undefined
  if (!token) return { user: null, token: null }
  const supabase = getSupabaseServer(token)
  const { data } = await supabase.auth.getUser()
  return { user: data.user ?? null, token }
}

