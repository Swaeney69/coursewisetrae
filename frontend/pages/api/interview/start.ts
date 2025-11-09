import { NextApiRequest, NextApiResponse } from 'next'
import { getQuestions, Question, StudentProfile } from '../../../lib/questionEngine'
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

    const { subject, gradeLevel } = req.body as StudentProfile
    
    if (!subject || !gradeLevel) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Generate questions
    const questions = getQuestions({ subject, gradeLevel }, 5)
    
    if (questions.length === 0) {
      return res.status(404).json({ error: 'No questions available for this profile' })
    }

    // Create a new session in Supabase
    const { data: session, error: sessionError } = await supabase
      .from('interview_sessions')
      .insert({
        user_id: userId,
        subject,
        grade_level: gradeLevel,
        status: 'in_progress',
        question_count: questions.length,
        current_question_index: 0
      })
      .select()
      .single()

    if (sessionError) {
      console.error('Error creating session:', sessionError)
      return res.status(500).json({ error: 'Failed to create session' })
    }

    // Store the questions for this session
    const sessionQuestions = questions.map((q, index) => ({
      session_id: session.id,
      question_id: q.id,
      order_index: index,
      topic: q.topic,
      bloom_level: q.bloomLevel
    }))

    const { error: questionsError } = await supabase
      .from('interview_session_questions')
      .insert(sessionQuestions)

    if (questionsError) {
      console.error('Error storing session questions:', questionsError)
      return res.status(500).json({ error: 'Failed to store session questions' })
    }

    // Return the first question and session ID
    return res.status(200).json({
      sessionId: session.id,
      currentQuestionIndex: 0,
      totalQuestions: questions.length,
      question: {
        id: questions[0].id,
        question: questions[0].question,
        topic: questions[0].topic
      }
    })
  } catch (error) {
    console.error('Error in start handler:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}