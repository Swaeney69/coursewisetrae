import { getSession } from './interviewSessionStore'
import { evaluateWithHint } from './answerEvaluation'

export function submitAnswerWithHint(sessionId: string, answer: string) {
  const s: any = getSession(sessionId)
  if (!s || s.ended) return { error: 'Session not found or ended' }
  const q = s.questions[s.currentIndex]
  const evalRes = evaluateWithHint(q, answer)
  const record = {
    questionId: q.id,
    answer,
    correct: evalRes.correct,
  }
  s.answers.push(record as any)
  if (evalRes.correct) {
    s.currentIndex += 1
  }
  return { session: s, record, hint: evalRes.hint }
}
