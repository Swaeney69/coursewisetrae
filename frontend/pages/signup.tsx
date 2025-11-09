import { useState } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../components/AuthProvider'
import Link from 'next/link'

export default function Signup() {
  const router = useRouter()
  const { signUp } = useAuth()
  const [name, setName] = useState('')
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
      // Basic client-side email validation and trimming
      const cleanedEmail = email.trim().toLowerCase()
      const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanedEmail)
      if (!emailValid) {
        throw new Error('Please enter a valid email like name@example.com')
      }
      // Use the simplified auth context for signup
      const data = await signUp(cleanedEmail, password, role)
      
      // Store user role preference
      localStorage.setItem('userRole', role)
      
      // Redirect new users: students go straight to AI interview; mentors to dashboard
      if (role === 'student') {
        router.push('/student/interview')
      } else {
        router.push('/mentor/dashboard')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={onSubmit} className="max-w-md w-full space-y-6 bg-white shadow rounded p-8">
        <h1 className="text-2xl font-bold">Create Your Account</h1>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <input className="w-full border rounded p-3" placeholder="Full name" value={name} onChange={e=>setName(e.target.value)} />
        <input className="w-full border rounded p-3" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="w-full border rounded p-3" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        
        <div className="w-full flex gap-4 items-center">
          <label className="text-sm text-gray-700">I am a:</label>
          <select className="flex-1 border rounded p-3" value={role} onChange={e=>setRole(e.target.value as any)}>
            <option value="student">Student</option>
            <option value="mentor">Mentor</option>
          </select>
        </div>
        
        <button className="w-full px-4 py-3 rounded bg-blue-600 text-white" disabled={loading}>
          {loading ? 'Creating...' : 'Create account'}
        </button>
        
        <p className="text-sm text-gray-600">
          Already have an account? <Link href="/login" className="text-blue-600">Log in</Link>
        </p>
      </form>
    </main>
  )
}
