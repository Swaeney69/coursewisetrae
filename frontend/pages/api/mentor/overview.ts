import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'
import { getRecommendations } from '../../../lib/questionEngine'
import { requireAuth } from '../../../lib/supabaseServerAuth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  try {
    // Authenticate and get a JWT-authenticated client
    const { supabase, userId } = await requireAuth(req)

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_KEY
    const hasServiceKey = Boolean(supabaseUrl && serviceKey)
    const server = hasServiceKey && supabaseUrl && serviceKey
      ? createClient(supabaseUrl, serviceKey)
      : supabase

    // Check caller role if we can access the users table
    let isMentor = false
    try {
      const { data: caller, error: callerError } = await server
        .from('users')
        .select('role, email, name')
        .eq('id', userId)
        .single()
      if (!callerError && caller && caller.role === 'mentor') {
        isMentor = true
      }
    } catch (roleErr) {
      // If role check fails (e.g., RLS or schema differences), proceed with limited data
      isMentor = false
    }

    // If we definitively know user is not a mentor, block access
    if (hasServiceKey && !isMentor) {
      return res.status(403).json({ error: 'Forbidden: mentor role required' })
    }

    // Fetch interview sessions robustly, accommodating schema differences
    const { data: rawSessions, error: sessionsError } = await server
      .from('interview_sessions')
      .select('*')
    // Avoid ordering by a column that may not exist across schema versions

    if (sessionsError) {
      // Gracefully return an empty overview rather than erroring the dashboard
      return res.json({ totalCompleted: 0, students: [] })
    }

    // Determine completion based on available fields
    const sessions = (rawSessions || []).filter((s: any) => {
      if ('status' in s) return s.status === 'completed'
      if ('completed_at' in s) return Boolean(s.completed_at)
      if ('ended_at' in s) return Boolean(s.ended_at)
      return true // fallback: include if no status fields present
    })

    // If no service key, RLS may restrict cross-user reads. In that case, show only own sessions.
    const visibleSessions = hasServiceKey ? sessions : sessions.filter((s: any) => s.user_id === userId)

    // Gather user info for display when possible
    const userIds = [...new Set((visibleSessions || []).map((s: any) => s.user_id))]
    let usersById: Record<string, { email: string; name: string }> = {}
    if (userIds.length) {
      const { data: users, error: usersError } = await server
        .from('users')
        .select('id, email, name')
        .in('id', userIds)
      if (!usersError && users) {
        usersById = Object.fromEntries((users || []).map((u: any) => [u.id, { email: u.email, name: u.name }]))
      }
    }

    // Build overview list with recommendations per student
    const list = (visibleSessions || []).map((s: any) => {
      const profile = { subject: s.subject, gradeLevel: s.grade_level }
      const score = 'score' in s ? s.score || 0 : ('total_score' in s ? s.total_score || 0 : 0)
      const recs = getRecommendations(profile as any, score)
      const user = usersById[s.user_id] || { email: 'unknown', name: 'Unknown' }
      const completedAt = 'completed_at' in s ? s.completed_at : ('ended_at' in s ? s.ended_at : s.started_at)
      return {
        sessionId: s.id,
        studentEmail: user.email,
        studentName: user.name,
        subject: s.subject,
        gradeLevel: s.grade_level,
        score,
        completedAt,
        recommendations: recs
      }
    })

    return res.json({
      totalCompleted: list.length,
      students: list
    })
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || 'Unexpected error' })
  }
}
