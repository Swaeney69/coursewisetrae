import { NextApiRequest, NextApiResponse } from 'next'
import { evaluateAnswer, Question } from '../../../lib/questionEngine'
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

    const { sessionId, questionId, answer } = req.body

    if (!sessionId || !questionId || !answer) {
      return res.status(400).json({ error: 'Missing required fields' })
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

    // Get the current question from the session
    const { data: sessionQuestions, error: questionsError } = await supabase
      .from('interview_session_questions')
      .select('*, questions(*)')
      .eq('session_id', sessionId)
      .eq('order_index', session.current_question_index)
      .single()

    if (questionsError || !sessionQuestions) {
      return res.status(404).json({ error: 'Question not found' })
    }

    // Get the question details
    const question = sessionQuestions.questions as unknown as Question
    
    // Evaluate the answer
    const evaluation = evaluateAnswer(question, answer)

    // Record the answer attempt
    const { error: answerError } = await supabase
      .from('interview_answers')
      .insert({
        session_id: sessionId,
        question_id: questionId,
        user_answer: answer,
        is_correct: evaluation.correct,
        attempt_number: session.current_question_index
      })

    if (answerError) {
      console.error('Error recording answer:', answerError)
      return res.status(500).json({ error: 'Failed to record answer' })
    }

    // If the answer is correct, advance to the next question
    if (evaluation.correct) {
      const nextQuestionIndex = session.current_question_index + 1
      
      // Update the session with the next question index
      const { error: updateError } = await supabase
        .from('interview_sessions')
        .update({ 
          current_question_index: nextQuestionIndex,
          status: nextQuestionIndex >= session.question_count ? 'completed' : 'in_progress'
        })
        .eq('id', sessionId)

      if (updateError) {
        console.error('Error updating session:', updateError)
        return res.status(500).json({ error: 'Failed to update session' })
      }

      // If this was the last question, return completion status
      if (nextQuestionIndex >= session.question_count) {
        return res.status(200).json({
          correct: true,
          completed: true,
          sessionId
        })
      }

      // Get the next question
      const { data: nextQuestion, error: nextQuestionError } = await supabase
        .from('interview_session_questions')
        .select('*, questions(*)')
        .eq('session_id', sessionId)
        .eq('order_index', nextQuestionIndex)
        .single()

      if (nextQuestionError || !nextQuestion) {
        return res.status(404).json({ error: 'Next question not found' })
      }

      // Return the next question
      return res.status(200).json({
        correct: true,
        completed: false,
        currentQuestionIndex: nextQuestionIndex,
        totalQuestions: session.question_count,
        question: {
          id: nextQuestion.question_id,
          question: nextQuestion.questions.question,
          topic: nextQuestion.topic
        }
      })
    } else {
      // If the answer is incorrect, return a hint
      return res.status(200).json({
        correct: false,
        hint: evaluation.hint,
        currentQuestionIndex: session.current_question_index,
        totalQuestions: session.question_count
      })
    }
  } catch (error) {
    console.error('Error in submit handler:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}