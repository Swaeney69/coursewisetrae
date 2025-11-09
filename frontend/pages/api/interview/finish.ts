import { NextApiRequest, NextApiResponse } from 'next'
import { getRecommendations } from '../../../lib/questionEngine'
import { requireAuth } from '../../../lib/supabaseServerAuth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    // Authenticate the user
    const { supabase, userId } = await requireAuth(req)
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const { sessionId } = req.body

    if (!sessionId) {
      return res.status(400).json({ error: 'Missing sessionId' })
    }

    // Get the session and verify it belongs to the user
    const { data: session, error: sessionError } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .single()

    if (sessionError || !session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    // Get all answers for this session
    const { data: answers, error: answersError } = await supabase
      .from('interview_answers')
      .select('*')
      .eq('session_id', sessionId)

    if (answersError) {
      console.error('Error fetching answers:', answersError)
      return res.status(500).json({ error: 'Failed to fetch answers' })
    }

    // Calculate score
    const correctAnswers = answers.filter(a => a.is_correct).length
    const score = session.question_count > 0 
      ? Math.round((correctAnswers / session.question_count) * 100) 
      : 0

    // Update session with score
    const { error: updateError } = await supabase
      .from('interview_sessions')
      .update({ 
        score,
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('id', sessionId)

    if (updateError) {
      console.error('Error updating session:', updateError)
      return res.status(500).json({ error: 'Failed to update session' })
    }

    // Generate recommendations
    const profile = {
      subject: session.subject,
      gradeLevel: session.grade_level
    }
    
    const recommendations = getRecommendations(profile, score)

    return res.status(200).json({
      score,
      recommendations
    })
  } catch (error) {
    console.error('Error in finish handler:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}