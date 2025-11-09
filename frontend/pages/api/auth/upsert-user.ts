import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')

  const { id, name, email, role } = req.body || {}
  if (!id || !name || !email || !role) return res.status(400).send('Missing id, name, email, or role')
  if (!['student','mentor'].includes(role)) return res.status(400).send('Invalid role')

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_KEY
    if (!supabaseUrl || !serviceKey) {
      return res.status(500).send('Supabase not configured: missing URL or service key')
    }
    const supabase = createClient(supabaseUrl, serviceKey)

    // Upsert by email to avoid unique constraint violations when a different id arrives
    // If a row with the same email exists, ignore the insert and fetch the existing user
    // First, try insert while ignoring duplicates on email to avoid id conflicts
    const { error: insertError } = await supabase
      .from('users')
      .upsert({ id, name, email, role }, { onConflict: 'email', ignoreDuplicates: true })

    if (insertError) return res.status(400).send(insertError.message)

    // Fetch existing user by email
    const { data: existingUser, error: selectError } = await supabase
      .from('users')
      .select('id, role')
      .eq('email', email)
      .limit(1)
      .single()

    if (selectError) return res.status(400).send(selectError.message)

    // If the role is different (e.g., switching to mentor), update it
    if (existingUser && existingUser.role !== role) {
      const { error: updateRoleError } = await supabase
        .from('users')
        .update({ role })
        .eq('id', existingUser.id)
      if (updateRoleError) return res.status(400).send(updateRoleError.message)
    }

    return res.json({ ok: true, userId: existingUser?.id || id })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Upsert user error')
  }
}
