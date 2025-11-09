import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_KEY

  const statuses: Record<string, string> = {
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl ? 'present' : 'missing',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey ? 'present' : 'missing',
    SUPABASE_SERVICE_KEY: serviceKey ? 'present' : 'missing',
  }

  const results: Record<string, string> = {}

  try {
    if (supabaseUrl && anonKey) {
      const anon = createClient(supabaseUrl, anonKey)
      // Try a light-weight call: get auth settings
      const { data: settings, error } = await anon.auth.getSession()
      results.client_anon = error ? `error: ${error.message}` : 'ok'
    } else {
      results.client_anon = 'skipped: missing env vars'
    }
  } catch (e: any) {
    results.client_anon = `exception: ${e?.message || 'unknown'}`
  }

  try {
    if (supabaseUrl && serviceKey) {
      const server = createClient(supabaseUrl, serviceKey)
      // Try server-side capability: list users count via table if exists
      const { data, error } = await server.from('users').select('id', { count: 'exact', head: true })
      results.server_table_users = error ? `error: ${error.message}` : 'ok'
    } else {
      results.server_table_users = 'skipped: missing env vars'
    }
  } catch (e: any) {
    results.server_table_users = `exception: ${e?.message || 'unknown'}`
  }

  return res.status(200).json({ statuses, results })
}
