import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getJSON, postJSON } from '../../lib/api'
import RequireSession from '../../components/RequireSession'
import LogoutButton from '../../components/LogoutButton'

interface ExamHistory {
  id: string
  score: number
  path: string | null
  created_at: string
  completion_score: number | null
}

interface ExamHistoryResponse {
  exams: ExamHistory[]
  pagination: {
    currentPage: number
    totalPages: number
    totalCount: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

export default function StudentDashboard() {
  const [saved, setSaved] = useState<string[]>([])
  const [recommended, setRecommended] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [interviewCompleted, setInterviewCompleted] = useState<boolean>(false)
  const [examScore, setExamScore] = useState<number | null>(null)
  const [examPath, setExamPath] = useState<string | null>(null)
  const [examTakenAt, setExamTakenAt] = useState<string | null>(null)
  const [examHistory, setExamHistory] = useState<ExamHistory[]>([])
  const [examHistoryPagination, setExamHistoryPagination] = useState<any>(null)
  const [currentExamPage, setCurrentExamPage] = useState(1)
  const [currentCoursePage, setCurrentCoursePage] = useState(1)
  const [coursesPerPage] = useState(5)

  async function load() {
    try {
      const userId = localStorage.getItem('userId')
      if (!userId) {
        setError('User not authenticated. Please log in again.')
        return
      }
      
      // Check interview completion from database instead of localStorage
      try {
        const profileCheck = await getJSON(`/ai-profiles/${userId}`)
        setInterviewCompleted(!!profileCheck.profile)
      } catch {
        setInterviewCompleted(false)
      }
      
      const s = await getJSON(`/students/${userId}/saved`)
      setSaved(s.courses || [])
      const r = await getJSON(`/recommendations/${userId}`)
      setRecommended(r.recommendations || [])
      const e = await getJSON(`/students/${userId}/exam`)
      setExamScore(typeof e.score === 'number' ? e.score : null)
      setExamPath(e.path || null)
      setExamTakenAt(e.takenAt || null)
      
      // Load exam history
      await loadExamHistory(currentExamPage)
    } catch (err: any) {
      setError(err.message)
    }
  }

  async function loadExamHistory(page: number) {
    try {
      const userId = localStorage.getItem('userId')
      if (!userId) return
      
      const historyData: ExamHistoryResponse = await getJSON(`/students/${userId}/exam-history?page=${page}&limit=5`)
      setExamHistory(historyData.exams)
      setExamHistoryPagination(historyData.pagination)
    } catch (err: any) {
      console.error('Failed to load exam history:', err)
    }
  }

  async function save(course: string) {
    try {
      const userId = localStorage.getItem('userId')
      if (!userId) {
        setError('User not authenticated. Please log in again.')
        return
      }
      await postJSON('/courses/save', { userId, course })
      setSaved(prev => Array.from(new Set([course, ...prev])))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const getPathBadge = (path: string | null) => {
    if (!path) return null
    const badgeClasses = {
      'Science': 'bg-blue-100 text-blue-800 border-blue-200',
      'Art': 'bg-purple-100 text-purple-800 border-purple-200',
      'Technology': 'bg-green-100 text-green-800 border-green-200',
      'Business': 'bg-orange-100 text-orange-800 border-orange-200'
    }
    const className = badgeClasses[path as keyof typeof badgeClasses] || 'bg-gray-100 text-gray-800 border-gray-200'
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${className}`}>
        {path}
      </span>
    )
  }

  const paginatedRecommended = recommended.slice(
    (currentCoursePage - 1) * coursesPerPage,
    currentCoursePage * coursesPerPage
  )
  const totalCoursePages = Math.ceil(recommended.length / coursesPerPage)

  useEffect(()=>{ load() },[])

  return (
    <RequireSession>
      <main className="p-6 max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Student Dashboard</h1>
          <LogoutButton />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <section className="border rounded p-4 bg-white">
          <h2 className="text-xl font-semibold mb-2">Latest Exam Performance</h2>
          {examScore === null && !examPath ? (
            <p className="text-gray-600">No exam results yet. Take the mock exam to see your performance and learning path.</p>
          ) : (
            <div className="space-y-2 text-gray-800">
              <p><span className="font-medium">Score:</span> {examScore}%</p>
              {examPath && (
                <p className="flex items-center gap-2">
                  <span className="font-medium">AI Path:</span> 
                  {getPathBadge(examPath)}
                </p>
              )}
              {examTakenAt && <p className="text-sm text-gray-600">Last taken: {new Date(examTakenAt).toLocaleString()}</p>}
            </div>
          )}
        </section>

        {examHistory.length > 0 && (
          <section className="border rounded p-4 bg-white">
            <h2 className="text-xl font-semibold mb-3">Exam History</h2>
            <div className="space-y-3">
              {examHistory.map((exam) => (
                <div key={exam.id} className="flex items-center justify-between p-3 bg-gray-50 rounded border">
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-medium">{exam.score}%</p>
                      <p className="text-sm text-gray-600">{new Date(exam.created_at).toLocaleDateString()}</p>
                    </div>
                    {exam.path && (
                      <div>
                        {getPathBadge(exam.path)}
                      </div>
                    )}
                  </div>
                  {exam.completion_score && (
                    <div className="text-sm text-gray-600">
                      Completion: {exam.completion_score}%
                    </div>
                  )}
                </div>
              ))}
            </div>
            {examHistoryPagination && examHistoryPagination.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-3 border-t">
                <button
                  onClick={() => {
                    setCurrentExamPage(prev => prev - 1)
                    loadExamHistory(currentExamPage - 1)
                  }}
                  disabled={!examHistoryPagination.hasPrevPage}
                  className="px-3 py-1 rounded bg-gray-200 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {examHistoryPagination.currentPage} of {examHistoryPagination.totalPages}
                </span>
                <button
                  onClick={() => {
                    setCurrentExamPage(prev => prev + 1)
                    loadExamHistory(currentExamPage + 1)
                  }}
                  disabled={!examHistoryPagination.hasNextPage}
                  className="px-3 py-1 rounded bg-gray-200 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </section>
        )}
        {!interviewCompleted && (
          <section className="border rounded p-4 bg-blue-50">
            <h2 className="text-lg font-semibold mb-2">Complete your AI Interview</h2>
            <p className="text-gray-700 mb-3">Answer a few quick questions so we can personalize your recommendations. It only takes a minute.</p>
            <Link href="/student/interview" className="inline-block px-4 py-2 rounded bg-blue-600 text-white">Start AI Interview</Link>
          </section>
        )}
        <section>
          <h2 className="text-xl font-semibold mb-2">Recommended Courses</h2>
          <div className="space-y-2">
            {recommended.length === 0 && <p className="text-gray-600">No recommendations yet. Complete onboarding and mock exam.</p>}
            {paginatedRecommended.map(c => (
              <div key={c} className="flex items-center justify-between border rounded p-3">
                <span>{c}</span>
                <button onClick={()=>save(c)} className="px-3 py-1 rounded bg-green-600 text-white">Save</button>
              </div>
            ))}
          </div>
          {totalCoursePages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-3 border-t">
              <button
                onClick={() => setCurrentCoursePage(prev => Math.max(1, prev - 1))}
                disabled={currentCoursePage === 1}
                className="px-3 py-1 rounded bg-gray-200 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {currentCoursePage} of {totalCoursePages} ({recommended.length} courses)
              </span>
              <button
                onClick={() => setCurrentCoursePage(prev => Math.min(totalCoursePages, prev + 1))}
                disabled={currentCoursePage === totalCoursePages}
                className="px-3 py-1 rounded bg-gray-200 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </section>
        <section>
          <h2 className="text-xl font-semibold mb-2">Saved Courses</h2>
          <ul className="list-disc pl-6">
            {saved.map(c => <li key={c}>{c}</li>)}
          </ul>
        </section>
      </main>
    </RequireSession>
  )
}
