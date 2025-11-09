import Link from 'next/link'
import RequireSession from '../../components/RequireSession'

export default function StudentOnboarding() {
  return (
    <RequireSession>
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-lg w-full space-y-6 bg-white shadow rounded p-8">
          <h1 className="text-2xl font-bold">Welcome to CourseWise</h1>
          <p className="text-gray-700">
            Let's personalize your learning journey. Start with a quick
            AI interview followed by a mock exam to unlock tailored recommendations.
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/student/interview" className="px-4 py-3 rounded bg-blue-600 text-white text-center">
              Start AI Interview
            </Link>
            <Link href="/student/dashboard" className="px-4 py-3 rounded border text-center">
              Skip for now, go to dashboard
            </Link>
          </div>
        </div>
      </main>
    </RequireSession>
  )
}

