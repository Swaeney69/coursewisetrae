import { useEffect, useMemo, useState } from 'react'
import { useSupabaseClient } from '@supabase/auth-helpers-react'
import LogoutButton from '../../components/LogoutButton'
import RequireSession from '../../components/RequireSession'

type Overview = {
  totalCompleted: number
  students: Array<{
    sessionId: string
    studentEmail: string
    studentName: string
    subject: string
    gradeLevel: string
    score: number
    completedAt: string
    recommendations: Array<{ title: string; description?: string }>
  }>
}

export default function MentorDashboard() {
  const supabase = useSupabaseClient()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Overview | null>(null)
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState<string>('')
  const [gradeFilter, setGradeFilter] = useState<string>('')

  useEffect(() => {
    async function load() {
      try {
        setError(null)
        setLoading(true)
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token) {
          setError('Not signed in')
          return
        }
        const res = await fetch('/api/mentor/overview', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!res.ok) {
          const text = await res.text()
          throw new Error(text || 'Failed to load overview')
        }
        const json = await res.json()
        setData(json)
      } catch (e: any) {
        setError(e?.message || 'Error loading dashboard')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [supabase])

  // Hooks must be called unconditionally and in the same order.
  // Compute memoized values before any conditional returns.
  const subjects = useMemo(() => {
    const set = new Set((data?.students || []).map(s => s.subject).filter(Boolean))
    return Array.from(set)
  }, [data])
  const grades = useMemo(() => {
    const set = new Set((data?.students || []).map(s => s.gradeLevel).filter(Boolean))
    return Array.from(set)
  }, [data])
  const uniqueStudents = useMemo(() => {
    const set = new Set((data?.students || []).map(s => s.studentEmail))
    return set.size
  }, [data])
  const averageScore = useMemo(() => {
    const list = (data?.students || []).map(s => s.score ?? 0)
    if (!list.length) return 0
    const sum = list.reduce((a, b) => a + b, 0)
    return Math.round(sum / list.length)
  }, [data])
  const filtered = useMemo(() => {
    let list = (data?.students || [])
    if (subjectFilter) list = list.filter(s => s.subject === subjectFilter)
    if (gradeFilter) list = list.filter(s => s.gradeLevel === gradeFilter)
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(s =>
        (s.studentName || '').toLowerCase().includes(q) ||
        (s.studentEmail || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [data, subjectFilter, gradeFilter, search])

  if (loading) {
    return (
      <RequireSession redirectTo="/login?role=mentor">
        <main className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-gray-200 rounded" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="h-24 bg-gray-200 rounded" />
              <div className="h-24 bg-gray-200 rounded" />
              <div className="h-24 bg-gray-200 rounded" />
            </div>
            <div className="h-10 bg-gray-200 rounded" />
            <div className="h-64 bg-gray-200 rounded" />
          </div>
        </main>
      </RequireSession>
    )
  }
  if (error) {
    return (
      <RequireSession redirectTo="/login?role=mentor">
        <main className="p-6">
          <div className="max-w-3xl mx-auto">
            <div className="border border-red-200 bg-red-50 text-red-700 rounded p-4">
              <p className="font-semibold">Unable to load mentor dashboard</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        </main>
      </RequireSession>
    )
  }

  return (
    <RequireSession redirectTo="/login?role=mentor">
    <main className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mentor Dashboard</h1>
        <LogoutButton />
      </div>

      {/* Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white shadow rounded p-4">
          <p className="text-sm text-gray-600">Total completed sessions</p>
          <p className="text-2xl font-bold">{data?.totalCompleted ?? 0}</p>
        </div>
        <div className="bg-white shadow rounded p-4">
          <p className="text-sm text-gray-600">Unique students</p>
          <p className="text-2xl font-bold">{uniqueStudents}</p>
        </div>
        <div className="bg-white shadow rounded p-4">
          <p className="text-sm text-gray-600">Average score</p>
          <p className="text-2xl font-bold">{averageScore}%</p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white shadow rounded p-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm text-gray-700 mb-1">Search</label>
            <input
              className="w-full border rounded p-2"
              placeholder="Search by student name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Subject</label>
            <select
              className="w-full border rounded p-2"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <option value="">All</option>
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Grade</label>
            <select
              className="w-full border rounded p-2"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
            >
              <option value="">All</option>
              {grades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Sessions table */}
      <section className="bg-white shadow rounded">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Student</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Subject</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Grade</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Score</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Completed</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Top Recommendation</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">No sessions match your filters.</td>
                </tr>
              )}
              {filtered.map((s) => {
                const topRec = s.recommendations && s.recommendations.length > 0 ? s.recommendations[0].title : '—'
                return (
                  <tr key={s.sessionId}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{s.studentName || s.studentEmail}</div>
                      <div className="text-xs text-gray-500">{s.studentEmail}</div>
                    </td>
                    <td className="px-4 py-3">{s.subject}</td>
                    <td className="px-4 py-3">{s.gradeLevel}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs">{s.score ?? 0}%</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{new Date(s.completedAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{topRec}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
    </RequireSession>
  )
}
