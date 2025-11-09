import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { useAuth } from '../components/AuthProvider'

export default function Login() {
  const router = useRouter()
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'student' | 'mentor'>('student')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      // Normalize credentials to avoid subtle mismatches
      const normalizedEmail = email.trim().toLowerCase()
      const cleanedPassword = password.trim()

      // Use the simplified auth context for login
      const data = await signIn(normalizedEmail, cleanedPassword)
      
      const userId = data.user?.id
      if (!userId) throw new Error('Login succeeded but user ID missing')

      // Store role preference for redirect
      localStorage.setItem('userRole', role)
      
      // Redirect based on role
      console.log(`Redirecting user to ${role} dashboard`)
      if (role === 'mentor') {
        router.push('/mentor/dashboard')
      } else {
        router.push('/student/dashboard')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign in')
    } finally {
      setLoading(false)
    }
  }

  // Preselect role if provided via query, e.g. /login?role=mentor
  useEffect(() => {
    const r = (router.query.role as string | undefined)?.toLowerCase()
    if (r === 'mentor' || r === 'student') {
      setRole(r as 'mentor' | 'student')
    }
  }, [router.query.role])

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={onSubmit} className="max-w-md w-full space-y-6 bg-white shadow rounded p-8">
        <h1 className="text-2xl font-bold">Login</h1>
        <p className="text-sm text-gray-600">Sign in as Student or Mentor</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <input className="w-full border rounded p-3" placeholder="Email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="w-full border rounded p-3" placeholder="Password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} />
        <div className="w-full flex gap-4 items-center">
          <label className="text-sm text-gray-700">Role</label>
          <select className="flex-1 border rounded p-3" value={role} onChange={e=>setRole(e.target.value as any)}>
            <option value="student">Student</option>
            <option value="mentor">Mentor</option>
          </select>
        </div>
        <button className="w-full px-4 py-3 rounded bg-blue-600 text-white" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
        <p className="text-sm text-gray-600">
          No account? <Link href="/signup" className="text-blue-600">Sign up</Link>
        </p>
        <p className="text-sm text-gray-600">
          <Link href="/reset-password" className="text-blue-600">Forgot password?</Link>
        </p>
      </form>
    </main>
  )
}
