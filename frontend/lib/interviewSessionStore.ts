import type { StudentProfile, Question } from './questionEngine'

type AnswerRecord = { questionId: string; userAnswer: string; correct: boolean }

type Session = {
  id: string
  profile: StudentProfile
  questions: Question[]
  answers: AnswerRecord[]
  currentIndex: number
  startedAt: number
}

const sessions = new Map<string, Session>()

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function createSession(profile: StudentProfile, questions: Question[], id?: string) {
  const finalId = id || genId()
  const session: Session = {
    id: finalId,
    profile,
    questions,
    answers: [],
    currentIndex: 0,
    startedAt: Date.now(),
  }
  sessions.set(finalId, session)
  return session
}

export function getSession(id: string) {
  return sessions.get(id)
}

export function submitAnswer(sessionId: string, questionId: string, userAnswer: string, correct: boolean) {
  const s = sessions.get(sessionId)
  if (!s) return null
  s.answers.push({ questionId, userAnswer, correct })
  // advance regardless of correctness (as per requirement)
  s.currentIndex = Math.min(s.currentIndex + 1, s.questions.length)
  return s
}

export function endSession(sessionId: string) {
  const s = sessions.get(sessionId)
  if (!s) return null
  sessions.delete(sessionId)
  return s
}
