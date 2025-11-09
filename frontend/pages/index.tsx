import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <header className="sticky top-0 bg-white/80 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded bg-blue-600" />
            <span className="text-xl font-bold">COURSEWISE</span>
          </div>
          <nav className="hidden sm:flex items-center gap-6 text-sm">
            <Link href="#features" className="text-gray-700 hover:text-blue-700">Features</Link>
            <Link href="#how-it-works" className="text-gray-700 hover:text-blue-700">How it works</Link>
            <Link href="/login" className="px-4 py-2 rounded bg-blue-600 text-white">Get started</Link>
          </nav>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-2 gap-10 items-center">
        <div className="space-y-6">
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
            Discover the right courses with personalized AI guidance
          </h1>
          <p className="text-gray-600 text-lg">
            CourseWise helps you find courses aligned with your interests and goals. Take a quick assessment, get tailored recommendations, and save your favorites.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/signup" className="px-6 py-3 rounded bg-blue-600 text-white font-medium">Create your account</Link>
            <Link href="/login" className="px-6 py-3 rounded border border-blue-600 text-blue-700 font-medium">I already have an account</Link>
          </div>
        </div>
        <div className="relative">
          <div className="rounded-xl border bg-white shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="font-semibold">Your learning journey</span>
              <span className="text-xs text-gray-500">Powered by AI</span>
            </div>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-blue-600" /> Onboarding chat to understand your goals</li>
              <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-blue-600" /> Mock exam to gauge your strengths</li>
              <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-blue-600" /> Personalized course recommendations</li>
              <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-blue-600" /> Save and manage your favorite courses</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="features" className="max-w-6xl mx-auto px-6 pb-16">
        <h2 className="text-2xl font-bold mb-6">Key features</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="rounded-lg border bg-white p-5">
            <h3 className="font-semibold mb-2">AI Chat Onboarding</h3>
            <p className="text-sm text-gray-600">Friendly AI helps discover your interests and goals.</p>
          </div>
          <div className="rounded-lg border bg-white p-5">
            <h3 className="font-semibold mb-2">Mock Assessment</h3>
            <p className="text-sm text-gray-600">Quick exam gauges strengths to tailor recommendations.</p>
          </div>
          <div className="rounded-lg border bg-white p-5">
            <h3 className="font-semibold mb-2">Personalized Recommendations</h3>
            <p className="text-sm text-gray-600">Courses matched to your profile and aspirations.</p>
          </div>
          <div className="rounded-lg border bg-white p-5">
            <h3 className="font-semibold mb-2">Saved Courses</h3>
            <p className="text-sm text-gray-600">Bookmark and track your favorite courses easily.</p>
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="max-w-6xl mx-auto px-6 py-10 text-sm text-gray-600 flex items-center justify-between">
          <span>© {new Date().getFullYear()} CourseWise</span>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-blue-700">Login</Link>
            <Link href="/signup" className="hover:text-blue-700">Sign up</Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
