import { useEffect, useMemo, useState } from 'react'
import RequireSession from '../../components/RequireSession'
import LogoutButton from '../../components/LogoutButton'
import { getJSON, postJSON } from '../../lib/api'
import { supabaseClient } from '../../lib/supabaseClient'

type Question = {
  id: string
  text: string
  options: string[]
  correctIndex: number
  explanation: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  optionTags?: ('STEM'|'Arts'|'Mixed'|'General')[]
}

export default function MockExam() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [flags, setFlags] = useState<Record<string, boolean>>({})
  const [currentIndex, setCurrentIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(1800)
  const [result, setResult] = useState<{ score: number; path: 'Science' | 'Art'; recommendations?: string[]; signals?: Record<string, number>; profile?: any } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [attemptId, setAttemptId] = useState('')
  const [showReview, setShowReview] = useState(false)
  const [userId, setUserId] = useState('')
  const [difficulty, setDifficulty] = useState<'easy'|'medium'|'hard'|'balanced'>('balanced')

  useEffect(() => {
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}`
    setAttemptId(id)
    ;(async () => {
      try {
        const s = await supabaseClient.auth.getSession()
        const uid = s?.data?.session?.user?.id || ''
        setUserId(uid)
        const params = new URLSearchParams()
        if (uid) params.set('userId', uid)
        if (difficulty) params.set('difficulty', difficulty)
        const path = `/exam/questions${params.toString() ? `?${params.toString()}` : ''}`
        const r = await getJSON(path)
        setQuestions(r.questions || [])
      } catch (e: any) {
        setError(e?.message || 'Failed to load questions')
      }
    })()
  }, [difficulty])

  useEffect(() => {
    const t = setInterval(() => setTimeLeft((s) => (s > 0 ? s - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (timeLeft === 0 && !submitted) {
      handleSubmit()
    }
  }, [timeLeft, submitted])

  useEffect(() => {
    const interval = setInterval(() => {
      try {
        postJSON('/exam/progress', { userId, attemptId, answers, timeLeft, flags, currentIndex })
      } catch {}
    }, 20000)
    return () => clearInterval(interval)
  }, [attemptId, answers, timeLeft, flags, currentIndex, userId])

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers])

  function selectAnswer(qid: string, idx: number) {
    if (submitted) return
    setAnswers((a) => ({ ...a, [qid]: idx }))
  }

  function toggleFlag(qid: string) {
    setFlags((f) => ({ ...f, [qid]: !f[qid] }))
  }

  function goto(idx: number) {
    if (idx >= 0 && idx < questions.length) setCurrentIndex(idx)
  }

  async function handleSubmit() {
    try {
      const res = await postJSON('/exam/submit', { userId, answers, questions })
      setResult(res)
      setSubmitted(true)
      setShowReview(false)
    } catch (err: any) {
      setError(err?.message || 'Submit error')
    }
  }

  const q = questions[currentIndex]
  const minutes = Math.floor(timeLeft / 60)
  const seconds = ('0' + (timeLeft % 60)).slice(-2)
  const timeStyle = timeLeft <= 300 ? 'bg-red-100 text-red-700' : timeLeft <= 600 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-200'
  const unansweredIds = useMemo(() => questions.map(qq=>qq.id).filter(id => answers[id] === undefined), [questions, answers])
  const flaggedIds = useMemo(() => Object.keys(flags).filter(id => flags[id]), [flags])
  const lastUnansweredIndex = useMemo(() => {
    if (unansweredIds.length === 0) return -1
    let last = -1
    unansweredIds.forEach(id => {
      const idx = questions.findIndex(qq => qq.id === id)
      if (idx > last) last = idx
    })
    return last
  }, [unansweredIds, questions])
  const isAtLastUnanswered = useMemo(() => {
    if (unansweredIds.length === 0) return true
    return currentIndex === lastUnansweredIndex
  }, [currentIndex, lastUnansweredIndex, unansweredIds])

  function gotoNextUnanswered() {
    const nextIdx = questions.findIndex((qq, i) => i > currentIndex && answers[qq.id] === undefined)
    if (nextIdx !== -1) {
      goto(nextIdx)
      return
    }
    const firstIdx = questions.findIndex(qq => answers[qq.id] === undefined)
    if (firstIdx !== -1) {
      goto(firstIdx)
      return
    }
    setShowReview(true)
  }

  function onNextCta() {
    if (isAtLastUnanswered) {
      setShowReview(true)
    } else {
      gotoNextUnanswered()
    }
  }

  return (
    <RequireSession>
      <main className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Mock Exam</h1>
          <div className="flex items-center gap-3">
            <div className={`px-3 py-1 rounded ${timeStyle}`} aria-live="polite" aria-label="Time remaining">
              Time left: {minutes}:{seconds}
            </div>
            <div className="px-3 py-1 rounded bg-gray-200" aria-label="Progress">
              Answered: {answeredCount}/{questions.length || 50}
            </div>
            <label className="flex items-center gap-2 text-sm" aria-label="Difficulty selector">
              <span>Difficulty:</span>
              <select
                className="border rounded p-1"
                value={difficulty}
                onChange={(e) => {
                  const val = e.target.value as 'easy'|'medium'|'hard'|'balanced'
                  setDifficulty(val)
                  // Reset state for a fresh attempt when difficulty changes
                  setAnswers({})
                  setFlags({})
                  setCurrentIndex(0)
                  setSubmitted(false)
                  setResult(null)
                  setTimeLeft(1800)
                  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}`
                  setAttemptId(id)
                }}
              >
                <option value="balanced">Balanced</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <LogoutButton />
          </div>
        </div>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

        {!q && <p className="text-gray-700">Loading questions…</p>}

        {q && (
          <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-4">
            <aside className="border rounded p-3 bg-white">
              <h2 className="font-semibold mb-2">Questions</h2>
              <div className="grid grid-cols-6 gap-2" aria-label="Question navigation">
                {questions.map((_, i) => {
                  const id = questions[i].id
                  const isAnswered = answers[id] !== undefined
                  const isFlagged = !!flags[id]
                  const isActive = i === currentIndex
                  return (
                    <button
                      key={id}
                      onClick={() => goto(i)}
                      className={`text-sm h-8 rounded border flex items-center justify-center ${
                        isActive ? 'bg-blue-600 text-white border-blue-600' : isAnswered ? 'bg-green-100 border-green-300' : 'bg-gray-50'
                      }`}
                      aria-current={isActive ? 'true' : 'false'}
                      aria-label={`Question ${i + 1}${isFlagged ? ' flagged' : ''}${isAnswered ? ' answered' : ''}`}
                    >
                      {i + 1}
                      {isFlagged && <span title="Flagged" className="ml-1 text-yellow-600">★</span>}
                    </button>
                  )
                })}
              </div>
              <div className="flex items-center gap-2 mt-3">
                <button onClick={() => goto(currentIndex - 1)} className="px-3 py-1 rounded border" disabled={currentIndex === 0}>
                  Previous
                </button>
                <button onClick={() => goto(currentIndex + 1)} className="px-3 py-1 rounded border" disabled={currentIndex >= questions.length - 1}>
                  Next
                </button>
              </div>
              <div className="mt-3">
                <button onClick={() => toggleFlag(q.id)} className="px-3 py-1 rounded bg-yellow-100 border border-yellow-300">
                  {flags[q.id] ? 'Unflag' : 'Flag for review'}
                </button>
              </div>
              {!submitted && (
                <div className="mt-4">
                  <button onClick={onNextCta} className="px-3 py-1 rounded bg-blue-600 text-white">
                    {isAtLastUnanswered ? 'Review & Submit' : 'Next Unanswered'}
                  </button>
                </div>
              )}
            </aside>

            <section className="border rounded p-4 bg-white space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Topic: {q.topic}</p>
                  <p className="text-sm text-gray-600">Difficulty: {q.difficulty}</p>
                </div>
                <p className="text-sm text-gray-600">Question {currentIndex + 1} of {questions.length}</p>
              </div>
              <h2 className="font-medium text-lg">{q.text}</h2>
              <fieldset aria-label="Answer choices">
                <div className="space-y-2">
                  {q.options.map((opt, idx) => (
                    <label key={idx} className={`flex items-center gap-3 p-2 border rounded ${submitted ? 'opacity-70' : ''}`}>
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={idx}
                        checked={answers[q.id] === idx}
                        onChange={() => selectAnswer(q.id, idx)}
                        disabled={submitted}
                        aria-checked={answers[q.id] === idx ? 'true' : 'false'}
                      />
                      <span className="font-medium w-6">{String.fromCharCode(65 + idx)}.</span>
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {!submitted && (
                <div className="flex items-center justify-between pt-3">
                  <button onClick={() => goto(currentIndex - 1)} className="px-3 py-2 rounded border" disabled={currentIndex === 0}>
                    Previous
                  </button>
                  <button onClick={() => goto(currentIndex + 1)} className="px-3 py-2 rounded border" disabled={currentIndex >= questions.length - 1}>
                    Next
                  </button>
                </div>
              )}
              {!submitted && (
                <div className="pt-2">
                  <button onClick={onNextCta} className="px-4 py-2 rounded bg-blue-600 text-white">{isAtLastUnanswered ? 'Review & Submit' : 'Next Unanswered'}</button>
                </div>
              )}
            </section>
          </div>
        )}

        {showReview && !submitted && (
          <div className="border rounded p-4 bg-white">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-semibold">Review Before Submit</h2>
              <button onClick={()=>setShowReview(false)} className="text-sm text-gray-600">Close</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium">Flagged Questions</h3>
                {flaggedIds.length === 0 ? (
                  <p className="text-sm text-gray-600">No flagged questions.</p>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {flaggedIds.map(id => {
                      const idx = questions.findIndex(qq=>qq.id===id)
                      return (
                        <button key={id} onClick={()=>{ goto(idx); setShowReview(false) }} className="px-3 py-1 rounded border">
                          {idx + 1}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-medium">Unanswered Questions</h3>
                {unansweredIds.length === 0 ? (
                  <p className="text-sm text-gray-600">All questions answered.</p>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {unansweredIds.map(id => {
                      const idx = questions.findIndex(qq=>qq.id===id)
                      return (
                        <button key={id} onClick={()=>{ goto(idx); setShowReview(false) }} className="px-3 py-1 rounded border">
                          {idx + 1}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <button onClick={handleSubmit} className="px-4 py-2 rounded bg-green-600 text-white">
                Submit Exam
              </button>
              <span className="text-sm text-gray-600">Navigate to flagged/unanswered above if needed before submit.</span>
            </div>
          </div>
        )}

        {submitted && result && (
          <section className="border rounded p-4 bg-white">
            <h2 className="text-xl font-semibold mb-2">Result</h2>
            <p>Score: {result.score}</p>
            <p>Path: {result.path}</p>
            {/* Pie chart visualization of signals */}
            {result.signals && (
              <div className="mt-4 grid gap-4 sm:grid-cols-[200px_1fr] items-start">
                <div
                  className="w-48 h-48 rounded-full mx-auto sm:mx-0"
                  style={{
                    background: (() => {
                      const stem = result.signals?.STEM || 0
                      const arts = result.signals?.Arts || 0
                      const mixed = result.signals?.Mixed || 0
                      const general = result.signals?.General || 0
                      const total = Math.max(1, stem + arts + mixed + general)
                      const pStem = (stem / total) * 100
                      const pArts = (arts / total) * 100
                      const pMixed = (mixed / total) * 100
                      const pGeneral = (general / total) * 100
                      const s1 = pStem
                      const s2 = s1 + pArts
                      const s3 = s2 + pMixed
                      const s4 = s3 + pGeneral
                      return `conic-gradient(#2563eb 0% ${s1}%, #ef4444 ${s1}% ${s2}%, #10b981 ${s2}% ${s3}%, #6b7280 ${s3}% ${s4}%)`
                    })()
                  }}
                  aria-label="Performance breakdown chart"
                />
                <div>
                  <h3 className="font-semibold">Performance Breakdown</h3>
                  <ul className="text-sm space-y-1 mt-2">
                    <li className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-blue-600" /> STEM: {result.signals.STEM || 0}</li>
                    <li className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-red-500" /> Arts: {result.signals.Arts || 0}</li>
                    <li className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-green-500" /> Mixed: {result.signals.Mixed || 0}</li>
                    <li className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-sm bg-gray-500" /> General: {result.signals.General || 0}</li>
                  </ul>
                </div>
              </div>
            )}
            {result.signals && (
              <div className="mt-2 text-sm text-gray-700">
                <p className="font-medium">Signals</p>
                <p>STEM: {result.signals.STEM || 0}, Arts: {result.signals.Arts || 0}, Mixed: {result.signals.Mixed || 0}, General: {result.signals.General || 0}</p>
              </div>
            )}
            {result.recommendations && result.recommendations.length > 0 && (
              <div className="mt-4">
                <h3 className="font-semibold">Recommended Courses</h3>
                <ul className="list-disc ml-5">
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Focused review of incorrect answers with correct answer and explanation */}
            {(() => {
              const incorrect = questions.filter((qq) => {
                const user = answers[qq.id]
                return user !== undefined && user !== qq.correctIndex
              })
              return (
                <div className="mt-6">
                  <h3 className="font-semibold">Review Incorrect Answers</h3>
                  {incorrect.length === 0 ? (
                    <p className="text-sm text-green-700">Great job! No incorrect answers.</p>
                  ) : (
                    <div className="space-y-3 mt-2">
                      {incorrect.map((qq) => {
                        const user = answers[qq.id] as number
                        const correctIdx = qq.correctIndex
                        return (
                          <div key={qq.id} className="p-3 border rounded bg-red-50">
                            <p className="font-medium">{qq.text}</p>
                            <p className="text-sm">
                              Your answer: <span className="font-medium">{String.fromCharCode(65 + user)}. {qq.options[user]}</span>
                            </p>
                            <p className="text-sm">
                              Correct answer: <span className="font-medium">{String.fromCharCode(65 + correctIdx)}. {qq.options[correctIdx]}</span>
                            </p>
                            <p className="text-gray-700 mt-1">Explanation: {qq.explanation}</p>
                            <p className="text-xs text-gray-600 mt-1">Topic: {qq.topic} • Difficulty: {qq.difficulty}</p>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })()}
            <div className="mt-4 space-y-3">
              <h3 className="font-semibold">Your Selections & Rationale</h3>
              <div className="space-y-2">
                {questions.map((qq) => {
                  const user = answers[qq.id]
                  const correct = user !== undefined && user === qq.correctIndex
                  return (
                    <div key={qq.id} className="p-3 border rounded">
                      <p className="font-medium">{qq.text}</p>
                      <p>
                        Your answer: {user !== undefined ? String.fromCharCode(65 + user) : '—'}
                      </p>
                      <p className={correct ? 'text-green-700' : 'text-red-700'}>
                        {user === undefined ? 'Unanswered' : correct ? 'Correct' : 'Incorrect'}
                      </p>
                      <p className="text-gray-700">{qq.explanation}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </RequireSession>
  )
}
